<?php

namespace Database\Seeders;

use App\Models\Coach;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Arr;

/** Demo coaches. Ids match the frontend's mock data so /coaches/:id links keep working. */
class CoachSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            [
                'id' => 1,
                'name' => 'Maya Santos',
                'photo_url' => 'https://i.pravatar.cc/150?img=5',
                'credentials' => 'CFP, Certified Financial Planner',
                'specialties' => ['Debt', 'Budgeting'],
                'languages' => ['English', 'Tagalog'],
                'session_types' => ['remote', 'in-person'],
                'city' => 'Chicago',
                'hourly_rate' => 80,
                'rating' => 4.9,
                'review_count' => 128,
                'reply_time' => '2 hrs',
                'bio' => 'Helps families pay down debt and build a monthly budget that actually sticks.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 2,
                'name' => 'David Okafor',
                'photo_url' => 'https://i.pravatar.cc/150?img=12',
                'credentials' => 'CFA, Chartered Financial Analyst',
                'specialties' => ['Investing', 'Retirement'],
                'languages' => ['English'],
                'session_types' => ['remote'],
                'city' => 'Remote',
                'hourly_rate' => 150,
                'rating' => 4.8,
                'review_count' => 94,
                'reply_time' => '1 hr',
                'bio' => 'Portfolio reviews and retirement projections for mid-career professionals.',
                'subscription_tier' => Coach::TIER_FEATURED,
            ],
            [
                'id' => 3,
                'name' => 'Linh Tran',
                'photo_url' => 'https://i.pravatar.cc/150?img=23',
                'credentials' => 'AFC, Accredited Financial Counselor',
                'specialties' => ['Budgeting', 'Student Loans'],
                'languages' => ['English', 'Vietnamese'],
                'session_types' => ['remote', 'in-person'],
                'city' => 'Houston',
                'hourly_rate' => 60,
                'rating' => 4.7,
                'review_count' => 211,
                'reply_time' => '3 hrs',
                'bio' => 'Plain-language student loan repayment plans and first-time budgeting help.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 4,
                'name' => 'Carlos Mendoza',
                'photo_url' => 'https://i.pravatar.cc/150?img=33',
                'credentials' => 'CFP, Certified Financial Planner',
                'specialties' => ['Retirement', 'Real Estate'],
                'languages' => ['English', 'Spanish'],
                'session_types' => ['in-person'],
                'city' => 'Los Angeles',
                'hourly_rate' => 120,
                'rating' => 4.9,
                'review_count' => 76,
                'reply_time' => '4 hrs',
                'bio' => 'Helps buyers weigh renting against buying while keeping retirement on track.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 5,
                'name' => 'Aisha Rahman',
                'photo_url' => 'https://i.pravatar.cc/150?img=44',
                'credentials' => 'CDFA, Certified Divorce Financial Analyst',
                'specialties' => ['Couples/Family', 'Budgeting'],
                'languages' => ['English', 'Urdu'],
                'session_types' => ['remote'],
                'city' => 'Remote',
                'hourly_rate' => 110,
                'rating' => 4.6,
                'review_count' => 52,
                'reply_time' => '2 hrs',
                'bio' => 'Helps couples and families split shared finances clearly and fairly.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 6,
                'name' => 'Kenji Watanabe',
                'photo_url' => 'https://i.pravatar.cc/150?img=52',
                'credentials' => 'CFP, Certified Financial Planner',
                'specialties' => ['Investing', 'Small Business'],
                'languages' => ['English', 'Japanese'],
                'session_types' => ['remote', 'in-person'],
                'city' => 'San Francisco',
                'hourly_rate' => 175,
                'rating' => 4.8,
                'review_count' => 139,
                'reply_time' => '1 hr',
                'bio' => 'Cash flow planning and investment strategy for founders and freelancers.',
                'subscription_tier' => Coach::TIER_FEATURED,
            ],
            [
                'id' => 7,
                'name' => 'Priya Nair',
                'photo_url' => 'https://i.pravatar.cc/150?img=60',
                'credentials' => 'AFC, Accredited Financial Counselor',
                'specialties' => ['Debt', 'Student Loans'],
                'languages' => ['English', 'Malayalam', 'Hindi'],
                'session_types' => ['remote'],
                'city' => 'Remote',
                'hourly_rate' => 45,
                'rating' => 4.5,
                'review_count' => 187,
                'reply_time' => '5 hrs',
                'bio' => 'Debt payoff coaching with a focus on credit card balances and consolidation.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 8,
                'name' => 'Marcus Bell',
                'photo_url' => 'https://i.pravatar.cc/150?img=68',
                'credentials' => 'CRPC, Chartered Retirement Planning Counselor',
                'specialties' => ['Retirement'],
                'languages' => ['English'],
                'session_types' => ['in-person'],
                'city' => 'Atlanta',
                'hourly_rate' => 95,
                'rating' => 4.7,
                'review_count' => 64,
                'reply_time' => '6 hrs',
                'bio' => 'Pension, 401(k), and Social Security planning for pre-retirees.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 9,
                'name' => 'Sofia Moretti',
                'photo_url' => 'https://i.pravatar.cc/150?img=15',
                'credentials' => 'CFP, Certified Financial Planner',
                'specialties' => ['Investing', 'Couples/Family'],
                'languages' => ['English', 'Italian', 'Spanish'],
                'session_types' => ['remote', 'in-person'],
                'city' => 'New York',
                'hourly_rate' => 130,
                'rating' => 4.9,
                'review_count' => 103,
                'reply_time' => '2 hrs',
                'bio' => 'Long-term investment planning for couples saving for education and retirement.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 10,
                'name' => 'Tomas Lindqvist',
                'photo_url' => 'https://i.pravatar.cc/150?img=70',
                'credentials' => 'EA, Enrolled Agent',
                'specialties' => ['Small Business', 'Budgeting'],
                'languages' => ['English', 'Swedish'],
                'session_types' => ['remote'],
                'city' => 'Remote',
                'hourly_rate' => 90,
                'rating' => 4.4,
                'review_count' => 41,
                'reply_time' => '8 hrs',
                'bio' => 'Tax-aware budgeting and bookkeeping basics for sole proprietors.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 11,
                'name' => 'Grace Kim',
                'photo_url' => 'https://i.pravatar.cc/150?img=29',
                'credentials' => 'CFP, Certified Financial Planner',
                'specialties' => ['Budgeting', 'Investing'],
                'languages' => ['English', 'Korean', 'Mandarin'],
                'session_types' => ['in-person'],
                'city' => 'Seattle',
                'hourly_rate' => 70,
                'rating' => 4.8,
                'review_count' => 88,
                'reply_time' => '3 hrs',
                'bio' => 'Simple investing for beginners who want a budget they can live with.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
            [
                'id' => 12,
                'name' => 'Hassan Ali',
                'photo_url' => 'https://i.pravatar.cc/150?img=41',
                'credentials' => 'AFC, Accredited Financial Counselor',
                'specialties' => ['Student Loans', 'Debt'],
                'languages' => ['English', 'Arabic'],
                'session_types' => ['remote', 'in-person'],
                'city' => 'Dearborn',
                'hourly_rate' => 55,
                'rating' => 4.6,
                'review_count' => 117,
                'reply_time' => '4 hrs',
                'bio' => 'Student loan forgiveness and repayment options explained step by step.',
                'subscription_tier' => Coach::TIER_FREE,
            ],
        ];

        // Unguarded so the explicit ids are kept (id is not mass assignable).
        Coach::unguarded(function () use ($rows) {
            foreach ($rows as $row) {
                $coach = Coach::updateOrCreate(
                    ['id' => $row['id']],
                    Arr::except($row, ['id', 'specialties', 'languages', 'session_types']) + [
                        'offers_remote' => in_array('remote', $row['session_types'], true),
                        'offers_in_person' => in_array('in-person', $row['session_types'], true),
                        'status' => Coach::STATUS_APPROVED,
                        'featured_until' => null,
                    ]
                );
                $coach->setTaxonomy($row['specialties'], $row['languages']);
            }
        });

        // PostgreSQL does not advance its id sequence when ids are inserted explicitly.
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("SELECT setval(pg_get_serial_sequence('coaches', 'id'), (SELECT MAX(id) FROM coaches))");
        }
    }
}