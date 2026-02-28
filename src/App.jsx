import React, { useState, useEffect, useRef } from 'react';

// รายการงานที่ต้องทำ (10 งาน)
const TASKS_DATA = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: `Task #${i + 1}`,
  progress: 0,
  status: 'pending' // pending, running, completed
}));

const MAX_PARALLEL = 2;

const TaskOrchestrator = () => {
  const [tasks, setTasks] = useState(TASKS_DATA);
  const [runningCount, setRunningCount] = useState(0);
  const [started, setStarted] = useState(false);
  // Ref to track which task IDs are currently being processed
  // (prevents double-starting between state update cycles)
  const processingRef = useRef(new Set());

  const processTask = (taskId) => {
    // Guard: don't start the same task twice
    if (processingRef.current.has(taskId)) return;
    processingRef.current.add(taskId);

    // 1. เปลี่ยนสถานะงานเป็น 'running'
    setTasks(prev =>
      prev.map(t => t.id === taskId ? { ...t, status: 'running', progress: 0 } : t)
    );

    let progress = 0;

    // 2. ใช้ setInterval เพื่อเพิ่ม progress: 0-100%
    const interval = setInterval(() => {
      progress = Math.min(progress + 10, 100);
      const isDone = progress >= 100;

      setTasks(prev =>
        prev.map(t =>
          t.id === taskId
            ? { ...t, progress, status: isDone ? 'completed' : 'running' }
            : t
        )
      );

      // 3. เมื่อครบ 100% - completed + ปล่อยคิว
      if (isDone) {
        // 4. clearInterval เพื่อ cleanup (ป้องกัน Memory Leak)
        clearInterval(interval);
        processingRef.current.delete(taskId);
        // ปล่อยตัวเพื่อให้งานถัดไปรันต่อได้
        setRunningCount(prev => prev - 1);
      }
    }, 200);
  };

  const startOrchestrator = () => {
    // ฟังก์ชันเริ่มการทำงานของระบบคิว
    setStarted(true);
  };

  // TODO: ใช้ useEffect เพื่อตรวจจับว่า runningCount < 2 และยังมีงาน pending ให้เริ่มงานใหม่
  // useEffect เป็นตัวควบคุม Semaphore (ตัวนับงานขนาน) เพื่อดึงงานออกจากคิวอัตโนมัติ
  useEffect(() => {
    if (!started) return;

    if (runningCount < MAX_PARALLEL) {
      // หางานถัดไปที่ยังไม่ได้เริ่ม
      const pendingTask = tasks.find(
        t => t.status === 'pending' && !processingRef.current.has(t.id)
      );
      if (pendingTask) {
        setRunningCount(prev => prev + 1);
        processTask(pendingTask.id);
      }
    }
  }, [tasks, runningCount, started]);

  const allDone = tasks.every(t => t.status === 'completed');

  return (
    <div style={{ padding: '30px' }}>
      <h1>Async Task Orchestrator (Max Parallel: {MAX_PARALLEL})</h1>
      <button
        onClick={startOrchestrator}
        disabled={started}
        style={{
          padding: '10px 20px',
          cursor: started ? 'not-allowed' : 'pointer',
          opacity: started ? 0.6 : 1,
          backgroundColor: allDone ? '#4caf50' : '#2196f3',
          color: '#fff',
          border: 'none',
          borderRadius: '6px',
          fontSize: '16px'
        }}
      >
        {allDone ? '✅ All Done!' : started ? '⏳ Processing...' : 'Start Processing 🚀'}
      </button>

      <div style={{ marginTop: '20px' }}>
        {tasks.map(task => (
          <div
            key={task.id}
            style={{ marginBottom: '15px', border: '1px solid #ddd', padding: '10px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {task.name} -{' '}
                <strong style={{
                  color: task.status === 'completed' ? '#4caf50'
                    : task.status === 'running' ? '#2196f3'
                      : '#999'
                }}>
                  {task.status}
                </strong>
              </span>
              <span>{task.progress}%</span>
            </div>
            {/* Progress Bar */}
            <div style={{ width: '100%', backgroundColor: '#eee', height: '10px', marginTop: '5px' }}>
              <div
                style={{
                  width: `${task.progress}%`,
                  backgroundColor: task.status === 'completed' ? '#4caf50' : '#2196f3',
                  height: '100%',
                  transition: 'width 0.1s linear'
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TaskOrchestrator;
