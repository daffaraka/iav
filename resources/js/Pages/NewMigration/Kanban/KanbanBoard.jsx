import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import KanbanColumn from './KanbanColumn';
import KanbanCard from './KanbanCard';
import { router } from '@inertiajs/react';

const COLUMNS = [
  { id: 'new', title: 'New' },
  { id: 'progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export default function KanbanBoard({ initialTasks = [], auth, taskWeights = [], onTaskClick, onAddTask }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [activeTask, setActiveTask] = useState(null);

  useEffect(() => {
    setTasks(initialTasks || []);
  }, [initialTasks]);

  const columns = useMemo(() => COLUMNS, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const canMoveTask = (task) => {
    if (!task || !auth?.user) return false;
    const isAdmin = auth.user.roles?.some((r) =>
      ['admin', 'super-admin'].includes(r.name?.toLowerCase())
    );
    if (isAdmin) return true;
    if (Number(task.pic_id) === Number(auth.user.id)) return true;
    return Boolean(task.collaborators?.some((c) => Number(c.id) === Number(auth.user.id)));
  };

  const handleDragStart = (event) => {
    const task = tasks.find((t) => t.id === event.active.id);
    if (!task || !canMoveTask(task)) {
      return;
    }
    setActiveTask(task);
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;
    if (activeId === overId) return;

    const isActiveTask = active.data.current?.type === 'Task';
    const isOverTask = over.data.current?.type === 'Task';
    const isOverColumn = over.data.current?.type === 'Column';

    if (!isActiveTask) return;

    setTasks((prev) => {
      const activeIndex = prev.findIndex((t) => t.id === activeId);
      if (activeIndex === -1 || !canMoveTask(prev[activeIndex])) return prev;

      if (isOverTask) {
        const overIndex = prev.findIndex((t) => t.id === overId);
        if (overIndex === -1) return prev;

        const updated = prev.map((item, idx) =>
          idx === activeIndex ? { ...item, column_id: prev[overIndex].column_id } : item
        );
        return arrayMove(updated, activeIndex, overIndex);
      }

      if (isOverColumn) {
        return prev.map((item, idx) =>
          idx === activeIndex ? { ...item, column_id: overId } : item
        );
      }

      return prev;
    });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) {
      setTasks(initialTasks || []);
      return;
    }

    const activeId = active.id;
    const movedTask = tasks.find((t) => t.id === activeId);
    const originalTask = initialTasks.find((t) => t.id === activeId);

    if (!movedTask || !originalTask || !canMoveTask(movedTask)) {
      setTasks(initialTasks || []);
      return;
    }

    const columnTasks = tasks.filter((t) => t.column_id === movedTask.column_id);
    const orderedIds = columnTasks.map((t) => t.id);
    const newPosition = orderedIds.indexOf(activeId);

    if (
      movedTask.column_id !== originalTask.column_id ||
      newPosition !== Number(originalTask.position ?? -1)
    ) {
      router.post(
        `/kanban/task/${activeId}/move`,
        {
          column_id: movedTask.column_id,
          position: Math.max(0, newPosition),
          ordered_ids: orderedIds,
        },
        {
          preserveScroll: true,
          onError: () => setTasks(initialTasks || []),
        }
      );
    }
  };

  const dropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({
      styles: {
        active: { opacity: '0.5' },
      },
    }),
  };

  return (
    <div className="h-full flex overflow-x-auto pb-4 gap-4 pt-1 kanban-column-scroll">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {columns.map((col) => (
          <KanbanColumn
            key={col.id}
            column={col}
            tasks={tasks.filter((task) => task.column_id === col.id)}
            taskWeights={taskWeights}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
          />
        ))}

        <DragOverlay dropAnimation={dropAnimation}>
          {activeTask ? <KanbanCard task={activeTask} taskWeights={taskWeights} isOverlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
