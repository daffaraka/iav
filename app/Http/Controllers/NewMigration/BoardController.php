<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\MasterLabel;
use App\Models\NewMigration\Board;
use App\Models\NewMigration\Project;
use App\Models\NewMigration\Task;
use App\Models\TaskWeight;
use App\Models\User;
use App\Support\DepartmentVisibility;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class BoardController extends Controller
{
    public function show(int $id)
    {
        $user = Auth::user();

        $board = Board::with([
            'boardable',
            'kategori:id,name',
            'pic:id,name',
            'departement:id,nama_dept',
        ])->findOrFail($id);

        $visibleDeptIds = DepartmentVisibility::ids($user);
        if ($visibleDeptIds !== null && $board->departement_id && !in_array((int) $board->departement_id, $visibleDeptIds, true)) {
            abort(403, 'Anda tidak memiliki akses ke board departemen ini.');
        }

        $tasks = Task::with([
            'pic:id,name,email',
            'departement:id,nama_dept',
            'checklists',
            'comments.user:id,name',
            'labels.masterLabel',
            'masterLabels',
            'collaborators:id,name,email',
            'histories.user:id,name',
        ])
            ->where('board_id', $board->id)
            ->orderBy('position')
            ->orderBy('id')
            ->get();

        $board->setRelation('tasks', $tasks);
        $board->append('score');

        $users = User::select('id', 'name', 'email', 'dept_id', 'departemen')
            ->orderBy('name')
            ->get();

        $masterLabels = MasterLabel::orderBy('name')->get();
        $taskWeights = TaskWeight::orderBy('weight')->get();

        return Inertia::render('NewMigration/Kanban/BoardView', [
            'board' => $board,
            'tasks' => $tasks,
            'users' => $users,
            'masterLabels' => $masterLabels,
            'taskWeights' => $taskWeights,
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'boardType' => 'nullable|in:kpi,non-kpi',
            'kpi_id' => 'nullable|exists:projects,id',
            'kategori_program_id' => 'nullable|exists:kategori_program_kerjas,id',
            'departement_id' => 'nullable|exists:departements,id',
            'start_date' => 'nullable|date',
            'target_date' => 'nullable|date',
            'prioritas' => 'nullable|in:low,medium,high',
            'bobot_board' => 'nullable|numeric|min:0',
            'kondisi_aktual' => 'nullable|string',
            'target_akhir_tahun' => 'nullable|string',
            'output_akhir' => 'nullable|string',
        ]);

        $boardType = $validated['boardType'] ?? (!empty($validated['kpi_id']) ? 'kpi' : 'non-kpi');
        $kpiId = $boardType === 'kpi' ? ($validated['kpi_id'] ?? null) : null;
        $bobotBoard = (float) ($validated['bobot_board'] ?? 0);
        $departementId = $validated['departement_id'] ?? $user->dept_id ?? null;

        if ($boardType === 'kpi') {
            if (!$kpiId) {
                return back()->withErrors(['kpi_id' => 'Main Project wajib dipilih untuk board terikat project.']);
            }

            $project = Project::findOrFail($kpiId);
            $departementId = $departementId ?? $project->departement_id;
            $existingBobot = (float) Board::where('boardable_type', Project::class)
                ->where('boardable_id', $project->id)
                ->sum('bobot_board');

            if (($existingBobot + $bobotBoard) > (float) $project->bobot) {
                $sisa = max(0, (float) $project->bobot - $existingBobot);
                return back()->withErrors([
                    'bobot_board' => "Total bobot Board melebihi Sisa Bobot WIG ({$sisa}).",
                ]);
            }
        }

        Board::create([
            'boardable_type' => $kpiId ? Project::class : null,
            'boardable_id' => $kpiId,
            'kategori_program_id' => $validated['kategori_program_id'] ?? null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'pic_id' => $user->id,
            'departement_id' => $departementId,
            'start_date' => !empty($validated['start_date']) ? Carbon::parse($validated['start_date'])->format('Y-m-d') : null,
            'target_date' => !empty($validated['target_date']) ? Carbon::parse($validated['target_date'])->format('Y-m-d') : null,
            'prioritas' => $validated['prioritas'] ?? null,
            'bobot_board' => $bobotBoard,
            'kondisi_aktual' => $validated['kondisi_aktual'] ?? null,
            'target_akhir_tahun' => $validated['target_akhir_tahun'] ?? null,
            'output_akhir' => $validated['output_akhir'] ?? null,
        ]);

        return back()->with('success', 'Program Kerja / Board berhasil dibuat.');
    }

    public function update(Request $request, int $id)
    {
        $board = Board::findOrFail($id);

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'boardType' => 'nullable|in:kpi,non-kpi',
            'kpi_id' => 'nullable|exists:projects,id',
            'kategori_program_id' => 'nullable|exists:kategori_program_kerjas,id',
            'departement_id' => 'nullable|exists:departements,id',
            'start_date' => 'nullable|date',
            'target_date' => 'nullable|date',
            'prioritas' => 'nullable|in:low,medium,high',
            'bobot_board' => 'nullable|numeric|min:0',
            'kondisi_aktual' => 'nullable|string',
            'target_akhir_tahun' => 'nullable|string',
            'output_akhir' => 'nullable|string',
        ]);

        $boardType = $validated['boardType']
            ?? ($board->boardable_type === Project::class ? 'kpi' : 'non-kpi');
        $kpiId = $boardType === 'kpi'
            ? ($validated['kpi_id'] ?? ($board->boardable_type === Project::class ? $board->boardable_id : null))
            : null;
        $bobotBoard = (float) ($validated['bobot_board'] ?? $board->bobot_board ?? 0);

        if ($boardType === 'kpi' && $kpiId) {
            $project = Project::findOrFail($kpiId);
            $existingBobot = (float) Board::where('boardable_type', Project::class)
                ->where('boardable_id', $project->id)
                ->where('id', '!=', $board->id)
                ->sum('bobot_board');

            if (($existingBobot + $bobotBoard) > (float) $project->bobot) {
                $sisa = max(0, (float) $project->bobot - $existingBobot);
                return back()->withErrors([
                    'bobot_board' => "Total bobot Board melebihi Sisa Bobot WIG ({$sisa}).",
                ]);
            }
        }

        $board->update([
            'boardable_type' => $kpiId ? Project::class : null,
            'boardable_id' => $kpiId,
            'kategori_program_id' => $validated['kategori_program_id'] ?? null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'departement_id' => $validated['departement_id'] ?? $board->departement_id,
            'start_date' => !empty($validated['start_date']) ? Carbon::parse($validated['start_date'])->format('Y-m-d') : null,
            'target_date' => !empty($validated['target_date']) ? Carbon::parse($validated['target_date'])->format('Y-m-d') : null,
            'prioritas' => $validated['prioritas'] ?? null,
            'bobot_board' => $bobotBoard,
            'kondisi_aktual' => $validated['kondisi_aktual'] ?? null,
            'target_akhir_tahun' => $validated['target_akhir_tahun'] ?? null,
            'output_akhir' => $validated['output_akhir'] ?? null,
        ]);

        return back()->with('success', 'Board berhasil diperbarui.');
    }

    public function destroy(int $id)
    {
        $board = Board::findOrFail($id);
        $board->delete();

        return back()->with('success', 'Board berhasil dihapus.');
    }
}
