import math
from itertools import combinations, pairwise

import cv2
import numpy as np

UNIT_QUAD = np.float32([[0, 0], [1, 0], [1, 1], [0, 1]])
EPSILON = 1e-6


def border(slot: dict) -> float:
    return slot["borderMm"] if slot["frame"] != "none" else 0


def rectangle(item: dict) -> np.ndarray:
    if "artworkWidthMm" in item:
        margin = 2 * border(item)
        size = np.array([item["artworkWidthMm"] + margin, item["artworkHeightMm"] + margin])
    else:
        size = np.array([item["widthMm"], item["heightMm"]])
    center = np.array([item["xMm"], item["yMm"]]) + size / 2
    angle = math.radians(item.get("rotationDeg", 0))
    c, s = math.cos(angle), math.sin(angle)
    return ((UNIT_QUAD - .5) * size) @ np.array([[c, s], [-s, c]]) + center


def overlaps(a: np.ndarray, b: np.ndarray) -> bool:
    for polygon in (a, b):
        edges = np.roll(polygon, -1, axis=0) - polygon
        for dx, dy in edges[:2]:
            normal = np.array([-dy, dx]) / math.hypot(dx, dy)
            first, second = a @ normal, b @ normal
            if min(first.max(), second.max()) - max(first.min(), second.min()) <= EPSILON:
                return False
    return True


def clearance(a: np.ndarray, b: np.ndarray) -> float:
    # For separated convex rectangles the closest pair includes a vertex.
    return min(abs(cv2.pointPolygonTest(other.astype(np.float32), tuple(point), True))
               for polygon, other in ((a, b), (b, a)) for point in polygon)


def project(wall: dict, points: np.ndarray) -> np.ndarray:
    target = np.float32([[p["x"], p["y"]] for p in wall["corners"]])
    matrix = cv2.getPerspectiveTransform(UNIT_QUAD, target)
    normalized = points / np.array([wall["widthMm"], wall["heightMm"]])
    return cv2.perspectiveTransform(normalized[None, :, :], matrix)[0]


def aperture(slot: dict) -> tuple[float, float, float, float]:
    return (slot["xMm"] + border(slot), slot["yMm"] + border(slot),
            slot["artworkWidthMm"], slot["artworkHeightMm"])


def split_crops(wall: dict) -> tuple[dict, dict, list[str]]:
    """Resolve group source mappings as normalized horizontal intervals and source ratios."""
    groups = {group["id"]: group for group in wall["splitGroups"]}
    assignments = {slot["id"]: slot["artworkId"] for slot in wall["slots"]}
    issues = []
    panels = {group_id: [] for group_id in groups}
    for slot in wall["slots"]:
        group_id = slot["groupId"]
        if group_id is None:
            continue
        if group_id not in panels:
            issues.append(f'{slot["label"]} refers to a missing split group.')
            continue
        panels[group_id].append(slot)
        assignments[slot["id"]] = groups[group_id]["artworkId"]

    crops = {}
    for index, (group_id, slots) in enumerate(panels.items(), 1):
        label = f"Split group {index}"
        if len(slots) < 2:
            issues.append(f"{label} needs at least two panels.")
            continue
        ordered = sorted(slots, key=lambda slot: aperture(slot)[0])
        apertures = [aperture(slot) for slot in ordered]
        left, top, _, height = apertures[0]
        edges = pairwise(apertures)
        if (any(abs(slot["rotationDeg"]) > EPSILON for slot in ordered)
                or any(abs(y - top) > EPSILON or abs(h - height) > EPSILON for _, y, _, h in apertures)
                or any(a[0] + a[2] > b[0] + EPSILON for a, b in edges)):
            issues.append(f"{label} needs level, equal-height apertures in a non-overlapping row.")
            continue
        skip_gaps = groups[group_id]["gapPolicy"] == "skip-gaps"
        span = apertures[-1][0] + apertures[-1][2] - left if skip_gaps else sum(a[2] for a in apertures)
        packed_x = 0
        for slot, (x, _, width, _) in zip(ordered, apertures):
            start = x - left if skip_gaps else packed_x
            crops[slot["id"]] = (start / span, (start + width) / span, span / height)
            packed_x += width
    return assignments, crops, issues


def inspect_wall(wall: dict) -> tuple[dict, dict, dict]:
    assignments, crops, issues = split_crops(wall)
    shapes = {"slots": [], "obstacles": []}
    wall_size = np.array([wall["widthMm"], wall["heightMm"]])
    polygons = {"slots": [], "obstacles": []}
    for kind, items in polygons.items():
        for item in wall[kind]:
            polygon = rectangle(item)
            items.append((item, polygon))
            if (polygon < -EPSILON).any() or (polygon > wall_size + EPSILON).any():
                issues.append(f'{item["label"]} extends beyond the wall.')
            else:
                shapes[kind].append({"id": item["id"], "points": project(wall, polygon).tolist()})
    for (first, a), (second, b) in combinations(polygons["slots"], 2):
        names = f'{first["label"]} and {second["label"]}'
        if overlaps(a, b):
            if not wall["allowOverlap"]:
                issues.append(f"{names} overlap. Move them or allow slot overlap.")
        elif wall["minGapMm"] and clearance(a, b) + .0001 < wall["minGapMm"]:
            issues.append(f'{names} need {wall["minGapMm"]:g} mm of clearance.')
    for slot, a in polygons["slots"]:
        for obstacle, b in polygons["obstacles"]:
            if overlaps(a, b):
                issues.append(f'{slot["label"]} intersects {obstacle["label"]}.')
    missing = [s["label"] for s in wall["slots"] if not assignments[s["id"]]]
    return {**shapes, "issues": issues, "missing": missing}, assignments, crops
