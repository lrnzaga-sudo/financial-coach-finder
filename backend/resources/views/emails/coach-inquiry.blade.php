Hi {{ $inquiry->coach->name }},

{{ $inquiry->name }} sent you a message through {{ config('app.name') }}:

{{ $inquiry->message }}

Reply to this email to answer them directly ({{ $inquiry->email }}).
