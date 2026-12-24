<?php

return [
    // Lets paid plans start without a payment provider. Never turn this on in production.
    'simulated_payments' => (bool) env('BILLING_SIMULATED', false),
    'prices' => ['pro' => ['month' => 19, 'year' => 190], 'featured' => ['month' => 49, 'year' => 490]],
];
