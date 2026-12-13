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
    "/api/model-install": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Status */
        get: operations["status_api_model_install_get"];
        put?: never;
        /** Install */
        post: operations["install_api_model_install_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/model-install/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancel */
        post: operations["cancel_api_model_install_cancel_post"];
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
    "/api/jobs/preflight": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Preflight */
        post: operations["preflight_api_jobs_preflight_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/csv": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Csv Mapping */
        post: operations["csv_mapping_api_jobs_csv_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Preview */
        post: operations["preview_api_jobs_preview_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Jobs */
        get: operations["jobs_api_jobs_get"];
        put?: never;
        /** Enqueue */
        post: operations["enqueue_api_jobs_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/{job}/manifest": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Manifest */
        get: operations["manifest_api_jobs__job__manifest_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/{job}/files/{idx}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Output */
        get: operations["output_api_jobs__job__files__idx__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/{job}/{action}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Control */
        post: operations["control_api_jobs__job___action__post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/{job}/folder/open": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Open Folder */
        post: operations["open_folder_api_jobs__job__folder_open_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/jobs/{job}/zip": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Zip Outputs */
        get: operations["zip_outputs_api_jobs__job__zip_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/models": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Models */
        get: operations["models_api_models_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/scenes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Generate */
        post: operations["generate_api_scenes_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/scenes/{job}/{idx}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Approve */
        post: operations["approve_api_scenes__job___idx__approve_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/scenes/{job}/{idx}/template": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Scene Template */
        post: operations["scene_template_api_scenes__job___idx__template_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/renames/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Preview */
        post: operations["preview_api_renames_preview_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/renames/{plan_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read */
        get: operations["read_api_renames__plan_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/renames/{plan_id}/advance": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Advance
         * @description Advance at most 25 files, with a checkpoint after each. Retry is idempotent.
         */
        post: operations["advance_api_renames__plan_id__advance_post"];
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
        /** Batch */
        Batch: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Title */
            title: string;
            /**
             * Format
             * @default png
             * @enum {string}
             */
            format: "png" | "jpeg" | "webp";
            /**
             * Longedge
             * @default 0
             * @enum {integer}
             */
            longEdge: 0 | 1440 | 3840;
            /** Items */
            items: components["schemas"]["Output"][];
        };
        /** CsvMapping */
        CsvMapping: {
            /** Csv */
            csv: string;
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
        /** InstallRequest */
        InstallRequest: {
            /**
             * Model
             * @enum {string}
             */
            model: "sd15" | "sdxl";
            /**
             * Acceptdownload
             * @constant
             */
            acceptDownload: true;
        };
        /** Output */
        Output: {
            /** Templateid */
            templateId: string;
            /** Revision */
            revision: number;
            /** Name */
            name: string;
            /** Mapping */
            mapping: {
                [key: string]: string;
            };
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
        /** RenameInput */
        RenameInput: {
            /** Folder */
            folder: string;
            /** Prefix */
            prefix: string;
        };
        /** RenamePlan */
        RenamePlan: {
            /** Id */
            id: string;
            /** Folder */
            folder: string;
            /** Prefix */
            prefix: string;
            /**
             * State
             * @default preview
             */
            state: string;
            /**
             * Error
             * @default
             */
            error: string;
            /** Rows */
            rows: components["schemas"]["RenameRow"][];
            /** Skipped */
            skipped: number;
        };
        /** RenameRow */
        RenameRow: {
            /** Before */
            before: string;
            /** After */
            after: string;
            /** Identity */
            identity: number[];
            /**
             * Done
             * @default false
             */
            done: boolean;
        };
        /** Scene */
        Scene: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Provider
             * @enum {string}
             */
            provider: "fixture" | "sd15" | "sdxl";
            /** Preset */
            preset: string;
            /** Prompt */
            prompt: string;
            /** Seed */
            seed: number;
            /** Variants */
            variants: number;
            /** Reference */
            reference?: string | null;
            /**
             * Sourcenotes
             * @default
             */
            sourceNotes: string;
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
    status_api_model_install_get: {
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
    install_api_model_install_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["InstallRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            202: {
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
    cancel_api_model_install_cancel_post: {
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
                    layers?: {
                        mask?: string | null;
                        overlay?: string | null;
                        opacity?: number;
                        shadow?: boolean;
                    };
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
                    layers?: {
                        mask?: string | null;
                        overlay?: string | null;
                        opacity?: number;
                        shadow?: boolean;
                    };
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
                    layers?: {
                        mask?: string | null;
                        overlay?: string | null;
                        opacity?: number;
                        shadow?: boolean;
                    };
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
                        layers?: {
                            mask?: string | null;
                            overlay?: string | null;
                            opacity?: number;
                            shadow?: boolean;
                        };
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
                        layers?: {
                            mask?: string | null;
                            overlay?: string | null;
                            opacity?: number;
                            shadow?: boolean;
                        };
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
    preflight_api_jobs_preflight_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Batch"];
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
    csv_mapping_api_jobs_csv_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CsvMapping"];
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
    preview_api_jobs_preview_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Batch"];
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
    jobs_api_jobs_get: {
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
    enqueue_api_jobs_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Batch"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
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
    manifest_api_jobs__job__manifest_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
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
    output_api_jobs__job__files__idx__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
                idx: number;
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
    control_api_jobs__job___action__post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
                action: "pause" | "resume" | "cancel" | "retry";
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
    open_folder_api_jobs__job__folder_open_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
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
    zip_outputs_api_jobs__job__zip_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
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
    models_api_models_get: {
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
    generate_api_scenes_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Scene"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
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
    approve_api_scenes__job___idx__approve_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
                idx: number;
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
    scene_template_api_scenes__job___idx__template_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                job: string;
                idx: number;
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
    preview_api_renames_preview_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RenameInput"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RenamePlan"];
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
    read_api_renames__plan_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                plan_id: string;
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
                    "application/json": components["schemas"]["RenamePlan"];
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
    advance_api_renames__plan_id__advance_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                plan_id: string;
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
                    "application/json": components["schemas"]["RenamePlan"];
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
