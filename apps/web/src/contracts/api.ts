export interface paths {
    "/api/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Health */
        get: operations["health_api_health_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/readiness": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Readiness */
        get: operations["readiness_api_readiness_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/system": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** System */
        get: operations["system_api_system_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/assets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Assets */
        get: operations["assets_api_assets_get"];
        put?: never;
        /** Upload */
        post: operations["upload_api_assets_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/sample": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Sample */
        post: operations["sample_api_sample_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/assets/{asset_id}/thumbnail": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Thumbnail */
        get: operations["thumbnail_api_assets__asset_id__thumbnail_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/layout/check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Check Layout */
        post: operations["check_layout_api_layout_check_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/draft": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Load Draft */
        get: operations["load_draft_api_draft_get"];
        /** Save Draft */
        put: operations["save_draft_api_draft_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/render": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Render File */
        post: operations["render_file_api_render_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Asset */
        Asset: {
            /**
             * Schemaversion
             * @default 1
             * @constant
             */
            schemaVersion: 1;
            /** Id */
            id: string;
            /** Name */
            name: string;
            /** Width */
            width: number;
            /** Height */
            height: number;
            /**
             * Format
             * @enum {string}
             */
            format: "PNG" | "JPEG" | "WEBP";
            /** Bytes */
            bytes: number;
        };
        /** HTTPValidationError */
        HTTPValidationError: {
            /** Detail */
            detail?: components["schemas"]["ValidationError"][];
        };
        /** Health */
        Health: {
            /**
             * Status
             * @constant
             */
            status: "ok";
        };
        /** Readiness */
        Readiness: {
            /**
             * Core
             * @constant
             */
            core: "ready";
            /**
             * Inference
             * @constant
             */
            inference: "not_configured";
            /** Diagnosticsavailable */
            diagnosticsAvailable: boolean;
        };
        /** ValidationError */
        ValidationError: {
            /** Location */
            loc: (string | number)[];
            /** Message */
            msg: string;
            /** Error Type */
            type: string;
            /** Input */
            input?: unknown;
            /** Context */
            ctx?: Record<string, never>;
        };
        /** WallGuide */
        WallGuide: {
            /** Id */
            id: string;
            /** Points */
            points: [
                number,
                number
            ][];
        };
        /** WallInspection */
        WallInspection: {
            /** Slots */
            slots: components["schemas"]["WallGuide"][];
            /** Obstacles */
            obstacles: components["schemas"]["WallGuide"][];
            /** Issues */
            issues: string[];
            /** Missing */
            missing: string[];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    health_api_health_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Health"];
                };
            };
        };
    };
    readiness_api_readiness_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Readiness"];
                };
            };
        };
    };
    system_api_system_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    assets_api_assets_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Asset"][];
                };
            };
        };
    };
    upload_api_assets_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Asset"];
                };
            };
        };
    };
    sample_api_sample_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Asset"][];
                };
            };
        };
    };
    thumbnail_api_assets__asset_id__thumbnail_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                asset_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    check_layout_api_layout_check_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @constant */
                    schemaVersion: 1;
                    backgroundId: string | null;
                    artworkId: string | null;
                    corners: {
                        x: number;
                        y: number;
                    }[];
                    /** @enum {unknown} */
                    fit: "contain" | "cover";
                    /** @enum {unknown} */
                    frame: "none" | "black" | "oak" | "white";
                    calibration: null | {
                        widthMm: number;
                        heightMm: number;
                    };
                    wall?: {
                        widthMm: number;
                        heightMm: number;
                        corners: {
                            x: number;
                            y: number;
                        }[];
                        calibrated: boolean;
                        minGapMm: number;
                        allowOverlap: boolean;
                        slots: {
                            id: string;
                            label: string;
                            xMm: number;
                            yMm: number;
                            artworkWidthMm: number;
                            artworkHeightMm: number;
                            rotationDeg: number;
                            /** @enum {unknown} */
                            frame: "none" | "black" | "oak" | "white";
                            borderMm: number;
                            /** @enum {unknown} */
                            fit: "contain" | "cover";
                            artworkId: string | null;
                            groupId: string | null;
                        }[];
                        obstacles: {
                            id: string;
                            label: string;
                            xMm: number;
                            yMm: number;
                            widthMm: number;
                            heightMm: number;
                        }[];
                        splitGroups: {
                            id: string;
                            artworkId: string | null;
                            /** @enum {unknown} */
                            gapPolicy: "skip-gaps" | "no-image-loss";
                        }[];
                    } | null;
                };
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WallInspection"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    load_draft_api_draft_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: unknown;
                    };
                };
            };
        };
    };
    save_draft_api_draft_put: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @constant */
                    schemaVersion: 1;
                    backgroundId: string | null;
                    artworkId: string | null;
                    corners: {
                        x: number;
                        y: number;
                    }[];
                    /** @enum {unknown} */
                    fit: "contain" | "cover";
                    /** @enum {unknown} */
                    frame: "none" | "black" | "oak" | "white";
                    calibration: null | {
                        widthMm: number;
                        heightMm: number;
                    };
                    wall?: {
                        widthMm: number;
                        heightMm: number;
                        corners: {
                            x: number;
                            y: number;
                        }[];
                        calibrated: boolean;
                        minGapMm: number;
                        allowOverlap: boolean;
                        slots: {
                            id: string;
                            label: string;
                            xMm: number;
                            yMm: number;
                            artworkWidthMm: number;
                            artworkHeightMm: number;
                            rotationDeg: number;
                            /** @enum {unknown} */
                            frame: "none" | "black" | "oak" | "white";
                            borderMm: number;
                            /** @enum {unknown} */
                            fit: "contain" | "cover";
                            artworkId: string | null;
                            groupId: string | null;
                        }[];
                        obstacles: {
                            id: string;
                            label: string;
                            xMm: number;
                            yMm: number;
                            widthMm: number;
                            heightMm: number;
                        }[];
                        splitGroups: {
                            id: string;
                            artworkId: string | null;
                            /** @enum {unknown} */
                            gapPolicy: "skip-gaps" | "no-image-loss";
                        }[];
                    } | null;
                };
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    render_file_api_render_post: {
        parameters: {
            query?: {
                format?: "png" | "jpeg" | "webp";
                preview?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @constant */
                    schemaVersion: 1;
                    backgroundId: string | null;
                    artworkId: string | null;
                    corners: {
                        x: number;
                        y: number;
                    }[];
                    /** @enum {unknown} */
                    fit: "contain" | "cover";
                    /** @enum {unknown} */
                    frame: "none" | "black" | "oak" | "white";
                    calibration: null | {
                        widthMm: number;
                        heightMm: number;
                    };
                    wall?: {
                        widthMm: number;
                        heightMm: number;
                        corners: {
                            x: number;
                            y: number;
                        }[];
                        calibrated: boolean;
                        minGapMm: number;
                        allowOverlap: boolean;
                        slots: {
                            id: string;
                            label: string;
                            xMm: number;
                            yMm: number;
                            artworkWidthMm: number;
                            artworkHeightMm: number;
                            rotationDeg: number;
                            /** @enum {unknown} */
                            frame: "none" | "black" | "oak" | "white";
                            borderMm: number;
                            /** @enum {unknown} */
                            fit: "contain" | "cover";
                            artworkId: string | null;
                            groupId: string | null;
                        }[];
                        obstacles: {
                            id: string;
                            label: string;
                            xMm: number;
                            yMm: number;
                            widthMm: number;
                            heightMm: number;
                        }[];
                        splitGroups: {
                            id: string;
                            artworkId: string | null;
                            /** @enum {unknown} */
                            gapPolicy: "skip-gaps" | "no-image-loss";
                        }[];
                    } | null;
                };
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
}
