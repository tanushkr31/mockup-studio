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
    "/api/templates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Templates */
        get: operations["list_templates_api_templates_get"];
        put?: never;
        /** Create Template */
        post: operations["create_template_api_templates_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/templates/{template_id}/revisions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Revisions */
        get: operations["revisions_api_templates__template_id__revisions_get"];
        put?: never;
        /** Append Revision */
        post: operations["append_revision_api_templates__template_id__revisions_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/templates/{template_id}/revisions/{revision}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Template */
        get: operations["get_template_api_templates__template_id__revisions__revision__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/templates/{template_id}/revisions/{revision}/thumbnail": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Thumbnail */
        get: operations["get_thumbnail_api_templates__template_id__revisions__revision__thumbnail_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/templates/{template_id}/revisions/{revision}/duplicate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Duplicate Template */
        post: operations["duplicate_template_api_templates__template_id__revisions__revision__duplicate_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/templates/{template_id}/revisions/{revision}/package": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Export Package */
        get: operations["export_package_api_templates__template_id__revisions__revision__package_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/templates/import": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Import Package */
        post: operations["import_package_api_templates_import_post"];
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
        /** TemplatePage */
        TemplatePage: {
            /** Items */
            items: components["schemas"]["TemplateSummary"][];
            /** Hasmore */
            hasMore: boolean;
        };
        /** TemplateSummary */
        TemplateSummary: {
            /** Title */
            title: string;
            /** Tags */
            tags?: string[];
            /**
             * Sourcenotes
             * @default
             */
            sourceNotes: string;
            /**
             * Exportformat
             * @default png
             * @enum {string}
             */
            exportFormat: "png" | "jpeg" | "webp";
            /** Templateid */
            templateId: string;
            /** Revision */
            revision: number;
            /** Createdat */
            createdAt: string;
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
            header?: {
                "X-Mockup-Template-Revision"?: string | null;
            };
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
    list_templates_api_templates_get: {
        parameters: {
            query?: {
                q?: string;
                offset?: number;
            };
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
                    "application/json": components["schemas"]["TemplatePage"];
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
    create_template_api_templates_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Title */
                    title: string;
                    /** Tags */
                    tags?: string[];
                    /**
                     * Sourcenotes
                     * @default
                     */
                    sourceNotes?: string;
                    /**
                     * Exportformat
                     * @default png
                     * @enum {string}
                     */
                    exportFormat?: "png" | "jpeg" | "webp";
                    /** Layout */
                    layout: {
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
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TemplateSummary"];
                };
            };
        };
    };
    revisions_api_templates__template_id__revisions_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                template_id: string;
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
                    "application/json": components["schemas"]["TemplateSummary"][];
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
    append_revision_api_templates__template_id__revisions_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                template_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Title */
                    title: string;
                    /** Tags */
                    tags?: string[];
                    /**
                     * Sourcenotes
                     * @default
                     */
                    sourceNotes?: string;
                    /**
                     * Exportformat
                     * @default png
                     * @enum {string}
                     */
                    exportFormat?: "png" | "jpeg" | "webp";
                    /** Layout */
                    layout: {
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
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TemplateSummary"];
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
    get_template_api_templates__template_id__revisions__revision__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                template_id: string;
                revision: number;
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
    get_thumbnail_api_templates__template_id__revisions__revision__thumbnail_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                template_id: string;
                revision: number;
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
    duplicate_template_api_templates__template_id__revisions__revision__duplicate_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                template_id: string;
                revision: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TemplateSummary"];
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
    export_package_api_templates__template_id__revisions__revision__package_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                template_id: string;
                revision: number;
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
    import_package_api_templates_import_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TemplateSummary"];
                };
            };
        };
    };
}
