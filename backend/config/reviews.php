<?php

return [
    // A client can review a coach once a sent inquiry is at least this many hours old.
    'min_hours_after_contact' => (int) env('REVIEW_MIN_HOURS', 24),
];