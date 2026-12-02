<?php
/* Nardoon private-panel bridge. Install only beside the public index.php. */
if (!is_file(__DIR__.'/wp-load.php')) { http_response_code(404); exit; }
require_once __DIR__.'/wp-load.php';
if (!function_exists('nd_private_request') || !nd_private_request()) { http_response_code(404); exit; }
nd_render_private_desk();
