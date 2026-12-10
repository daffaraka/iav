<?php

namespace App\Http\Controllers;

use App\Models\LeadMeasure;
use App\Models\TaskProcess;
use Illuminate\Http\Request;

class TaskProcessController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    public function storeByLeadMeasure(Request $request, LeadMeasure $lead_measure)
    {
        $validated = $request->validate([
            'nama_tugas' => 'required|string|max:255',
            'deskripsi' => 'nullable|string',
            'jumlah_realisasi' => 'nullable|numeric',
            'tanggal_realisasi' => 'required|date',
            'status_tugas' => 'nullable'
        ]);

        $task = new TaskProcess();
        $task->lead_measure_id = $lead_measure->id;
        $task->nama_tugas = $validated['nama_tugas'];
        $task->deskripsi = $validated['deskripsi'] ?? null;
        $task->jumlah_realisasi = $validated['jumlah_realisasi'] ?? 0;
        $task->tanggal_realisasi = $validated['tanggal_realisasi'];
        $task->status_tugas = isset($validated['status_tugas']) ? (string) $validated['status_tugas'] : '0';
        $task->save();

        return redirect()->back()->with('success', 'Task baru berhasil ditambahkan');
    }

    /**
     * Display the specified resource.
     */
    public function show(TaskProcess $taskProcess)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(TaskProcess $taskProcess)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, TaskProcess $taskProcess)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(TaskProcess $taskProcess)
    {
        //
    }

    public function toggleStatus(Request $request)
    {
        $request->validate([
            'id' => 'required|exists:task_processes,id',
            'status_tugas' => 'required'
        ]);

        $taskProcess = TaskProcess::findOrFail($request->id);
        $taskProcess->status_tugas = (string) $request->status_tugas;
        $taskProcess->save();

        if ($request->wantsJson()) {
            return response()->json(['status' => 'success', 'message' => 'Status berhasil diubah']);
        }

        return redirect()->back()->with('success', 'Status berhasil diubah');
    }
}
