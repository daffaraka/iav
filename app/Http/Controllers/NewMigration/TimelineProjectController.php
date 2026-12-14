<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\Departement;
use App\Models\KategoriProgramKerja;
use App\Models\NewMigration\Board;
use App\Models\NewMigration\ProgramKerja;
use App\Models\NewMigration\Project;
use App\Models\User;
use App\Support\DepartmentVisibility;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class TimelineProjectController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        $projectsQuery = Project::with([
            'boards.tasks',
            'boards.pic:id,name',
            'boards.kategori:id,name',
            'departement:id,nama_dept',
            'pic:id,name',
        ])->latest();
        DepartmentVisibility::apply($projectsQuery, $user);
        $projects = $projectsQuery->get();

        $projects->each(function ($project) {
            $project->boards->each->append('score');
        });

        $programKerjasQuery = ProgramKerja::with([
            'boards.tasks',
            'boards.pic:id,name',
            'boards.kategori:id,name',
            'departement:id,nama_dept',
            'pic:id,name',
            'kategori:id,name',
        ])->latest();
        DepartmentVisibility::apply($programKerjasQuery, $user);
        $programKerjas = $programKerjasQuery->get();

        $independentBoardsQuery = Board::with([
            'tasks',
            'pic:id,name',
            'departement:id,nama_dept',
            'kategori:id,name',
        ])->whereNull('boardable_type')->latest();
        DepartmentVisibility::apply($independentBoardsQuery, $user);
        $independentBoards = $independentBoardsQuery->get();
        $independentBoards->each->append('score');

        $departementsQuery = Departement::query();
        $visibleDeptIds = DepartmentVisibility::ids($user);
        if ($visibleDeptIds !== null) {
            $departementsQuery->whereIn('id', $visibleDeptIds);
        }
        $departements = $departementsQuery->orderBy('nama_dept')->get();

        $kategoriPrograms = KategoriProgramKerja::orderBy('name')->get();
        $users = User::select('id', 'name', 'dept_id', 'departemen')->orderBy('name')->get();

        return Inertia::render('NewMigration/TimelineProject/TimelineProjectIndex', [
            'projects' => $projects,
            'programKerjas' => $programKerjas,
            'independentBoards' => $independentBoards,
            'departements' => $departements,
            'kategoriPrograms' => $kategoriPrograms,
            'users' => $users,
        ]);
    }

    public function create()
    {
        $departements = Departement::all();
        $users = User::select('id', 'name', 'dept_id', 'departemen')->get();

        return Inertia::render('NewMigration/Wig/WigCreate', [
            'departements' => $departements,
            'users' => $users,
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'nullable|date',
            'target_date' => 'nullable|date',
            'departement_id' => 'nullable|exists:departements,id',
            'department_id' => 'nullable|exists:departements,id',
            'bobot_kpi' => 'nullable|numeric|min:0',
            'type' => 'nullable|in:wig,program_kerja',
            'kategori_program_id' => 'nullable|exists:kategori_program_kerjas,id',
        ]);

        $deptId = $validated['departement_id']
            ?? $validated['department_id']
            ?? $user->dept_id
            ?? null;

        $data = [
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'start_date' => !empty($validated['start_date']) ? Carbon::parse($validated['start_date'])->format('Y-m-d') : null,
            'target_date' => !empty($validated['target_date']) ? Carbon::parse($validated['target_date'])->format('Y-m-d') : null,
            'departement_id' => $deptId,
            'pic_id' => $user->id,
            'bobot' => $validated['bobot_kpi'] ?? 100,
        ];

        $type = $validated['type'] ?? 'wig';
        if ($type === 'program_kerja') {
            if (!empty($validated['kategori_program_id'])) {
                $data['kategori_program_id'] = $validated['kategori_program_id'];
            }
            ProgramKerja::create($data);
        } else {
            Project::create($data);
        }

        return redirect()->back()->with('success', 'Project berhasil dibuat.');
    }

    public function show(int $id)
    {
        $project = Project::with(['boards.tasks', 'boards.pic', 'departement', 'pic'])->findOrFail($id);
        $project->boards->each->append('score');

        return Inertia::render('NewMigration/TimelineProject/TimelineProjectShow', [
            'project' => $project,
        ]);
    }

    public function edit(int $id)
    {
        $project = Project::findOrFail($id);
        $departements = Departement::all();
        $users = User::select('id', 'name')->get();

        return Inertia::render('NewMigration/Wig/WigEdit', [
            'project' => $project,
            'departements' => $departements,
            'users' => $users,
        ]);
    }

    public function update(Request $request, int $id)
    {
        $type = $request->get('type', 'wig');
        $model = $type === 'program_kerja' ? ProgramKerja::findOrFail($id) : Project::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'nullable|date',
            'target_date' => 'nullable|date',
            'departement_id' => 'nullable|exists:departements,id',
            'department_id' => 'nullable|exists:departements,id',
            'bobot_kpi' => 'nullable|numeric|min:0',
            'kategori_program_id' => 'nullable|exists:kategori_program_kerjas,id',
        ]);

        $data = [];
        if (array_key_exists('title', $validated)) $data['title'] = $validated['title'];
        if (array_key_exists('description', $validated)) $data['description'] = $validated['description'];
        if (array_key_exists('start_date', $validated)) {
            $data['start_date'] = $validated['start_date'] ? Carbon::parse($validated['start_date'])->format('Y-m-d') : null;
        }
        if (array_key_exists('target_date', $validated)) {
            $data['target_date'] = $validated['target_date'] ? Carbon::parse($validated['target_date'])->format('Y-m-d') : null;
        }
        if (array_key_exists('departement_id', $validated)) {
            $data['departement_id'] = $validated['departement_id'];
        } elseif (array_key_exists('department_id', $validated)) {
            $data['departement_id'] = $validated['department_id'];
        }
        if (array_key_exists('bobot_kpi', $validated)) $data['bobot'] = $validated['bobot_kpi'];
        if ($type === 'program_kerja' && array_key_exists('kategori_program_id', $validated)) {
            $data['kategori_program_id'] = $validated['kategori_program_id'];
        }

        $model->update($data);

        return redirect()->back()->with('success', 'Project berhasil diperbarui.');
    }

    public function destroy(Request $request, int $id)
    {
        try {
            $type = $request->get('type', 'wig');
            $model = $type === 'program_kerja' ? ProgramKerja::findOrFail($id) : Project::findOrFail($id);
            $model->delete();

            return redirect()->back()->with('success', 'Project berhasil dihapus.');
        } catch (QueryException $e) {
            return redirect()->back()->withErrors(['message' => 'Gagal menghapus: Project ini masih terkait dengan data lain.']);
        }
    }
}
