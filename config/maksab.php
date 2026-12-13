<?php

return [

    /*
    | The courier desk reads orders with this token on the server.
    | The browser never receives the Maksab admin credential.
    |
    */

    'url' => env('MAKSAB_API_URL'),

    'token' => env('MAKSAB_API_TOKEN'),

    'timeout' => (int) env('MAKSAB_API_TIMEOUT', 8),

];
