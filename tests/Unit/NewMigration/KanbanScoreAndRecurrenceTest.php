<?php

use App\Models\NewMigration\Board;
use App\Models\NewMigration\Task;
use Illuminate\Support\Collection;

test('non-recurring task has recurrence count of 1 and empty occurrence dates', function () {
    $task = new Task([
        'title' => 'Regular Task',
        'priority' => 'low',
        'column_id' => 'new',
    ]);

    expect($task->occurrence_dates)->toBe([])
        ->and($task->recurrence_count)->toBe(1);
});

test('daily recurring task without due date defaults to 30 occurrences', function () {
    $task = new Task([
        'title' => 'Daily Standup',
        'recurrence' => 'daily',
        'request_date' => '2026-11-01',
    ]);

    expect($task->recurrence_count)->toBe(30)
        ->and($task->occurrence_dates[0])->toBe('2026-11-01')
        ->and($task->occurrence_dates[29])->toBe('2026-11-30');
});

test('weekly recurring task with explicit due date expands exact occurrences', function () {
    $task = new Task([
        'title' => 'Weekly Report',
        'recurrence' => 'weekly',
        'request_date' => '2026-11-01',
        'due_date' => '2026-11-22',
    ]);

    expect($task->occurrence_dates)->toBe([
        '2026-11-01',
        '2026-11-08',
        '2026-11-15',
        '2026-11-22',
    ])->and($task->recurrence_count)->toBe(4);
});

test('board score proportionally weights regular and recurring tasks', function () {
    $board = new Board(['bobot_board' => 100]);

    $regularDone = new Task([
        'priority' => 'high', // weight 5
        'column_id' => 'done',
    ]);

    $recurringHalfDone = new Task([
        'priority' => 'high', // weight 5 * 2 occurrences = 10 max, 1 done = 5 completed
        'recurrence' => 'weekly',
        'request_date' => '2026-11-01',
        'due_date' => '2026-11-08',
        'recurrence_statuses' => ['2026-11-01' => 'done', '2026-11-08' => 'new'],
    ]);

    $board->setRelation('tasks', new Collection([$regularDone, $recurringHalfDone]));

    // Completed weight: 5 + 5 = 10 out of Max weight: 5 + 10 = 15 => 66.67% of 100
    expect($board->score)->toBe(66.67);
});
