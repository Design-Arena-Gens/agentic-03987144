'use client';

import { useState, useEffect } from 'react';
import { CheckCircle2, X, Info } from 'lucide-react';

type TaskCategory = 'urgent-important' | 'not-urgent-important' | 'urgent-not-important' | 'not-urgent-not-important';

interface Task {
  id: string;
  text: string;
  category: TaskCategory;
  urgency: number;
  importance: number;
}

interface Scores {
  urgency: number;
  importance: number;
}

const STORAGE_KEY = 'eisenhower-tasks';

export default function EisenhowerMatrix() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputText, setInputText] = useState('');
  const [scores, setScores] = useState<Scores>({ urgency: 5, importance: 5 });
  const [showScoring, setShowScoring] = useState(true);
  const [manualOverride, setManualOverride] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setTasks(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const analyzeTask = (text: string): Scores => {
    const lowerText = text.toLowerCase();

    const urgencyKeywords = [
      { words: ['asap', 'urgent', 'immediately', 'now', 'today', 'deadline', 'emergency'], weight: 3 },
      { words: ['soon', 'this week', 'tomorrow', 'quickly', 'fast'], weight: 2 },
      { words: ['later', 'eventually', 'someday', 'when possible'], weight: -2 },
    ];

    const importanceKeywords = [
      { words: ['critical', 'important', 'essential', 'vital', 'crucial', 'priority', 'must'], weight: 3 },
      { words: ['significant', 'key', 'major', 'necessary'], weight: 2 },
      { words: ['minor', 'trivial', 'optional', 'nice to have'], weight: -2 },
    ];

    let urgency = 5;
    let importance = 5;

    urgencyKeywords.forEach(({ words, weight }) => {
      words.forEach(word => {
        if (lowerText.includes(word)) {
          urgency = Math.max(1, Math.min(10, urgency + weight));
        }
      });
    });

    importanceKeywords.forEach(({ words, weight }) => {
      words.forEach(word => {
        if (lowerText.includes(word)) {
          importance = Math.max(1, Math.min(10, importance + weight));
        }
      });
    });

    return { urgency, importance };
  };

  const determineCategory = (urgency: number, importance: number): TaskCategory => {
    if (urgency >= 6 && importance >= 6) return 'urgent-important';
    if (urgency < 6 && importance >= 6) return 'not-urgent-important';
    if (urgency >= 6 && importance < 6) return 'urgent-not-important';
    return 'not-urgent-not-important';
  };

  const handleInputChange = (text: string) => {
    setInputText(text);
    if (!manualOverride && text.trim()) {
      const analyzed = analyzeTask(text);
      setScores(analyzed);
    }
  };

  const addTask = () => {
    if (inputText.trim()) {
      const category = determineCategory(scores.urgency, scores.importance);
      const newTask: Task = {
        id: Date.now().toString(),
        text: inputText,
        category,
        urgency: scores.urgency,
        importance: scores.importance,
      };
      setTasks([...tasks, newTask]);
      setInputText('');
      setScores({ urgency: 5, importance: 5 });
      setManualOverride(false);
    }
  };

  const completeTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  const getCategoryTasks = (category: TaskCategory) => {
    return tasks.filter(task => task.category === category);
  };

  const categoryColors = {
    'urgent-important': 'bg-red-500',
    'not-urgent-important': 'bg-amber-500',
    'urgent-not-important': 'bg-blue-500',
    'not-urgent-not-important': 'bg-emerald-500',
  };

  const categoryLabels = {
    'urgent-important': 'DO FIRST',
    'not-urgent-important': 'SCHEDULE',
    'urgent-not-important': 'DELEGATE',
    'not-urgent-not-important': 'ELIMINATE',
  };

  const TaskCard = ({ task }: { task: Task }) => (
    <div className={`${categoryColors[task.category]} bg-opacity-20 border-2 border-current rounded-lg p-3 mb-2 group hover:bg-opacity-30 transition-all`}>
      <div className="flex items-start justify-between gap-2">
        <p className="flex-1 text-sm">{task.text}</p>
        <button
          onClick={() => completeTask(task.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 hover:scale-110"
          title="Complete task"
        >
          <CheckCircle2 className="w-5 h-5 text-green-400" />
        </button>
      </div>
      <div className="text-xs mt-2 opacity-70">
        U: {task.urgency}/10 | I: {task.importance}/10
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Add New Task</h2>
          <button
            onClick={() => setShowScoring(!showScoring)}
            className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
          >
            <Info className="w-4 h-4" />
            {showScoring ? 'Hide' : 'Show'} Scoring
          </button>
        </div>

        {showScoring && (
          <div className="mb-4 p-4 bg-slate-700 rounded-lg border border-slate-600">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Task Scoring System</h3>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={manualOverride}
                  onChange={(e) => setManualOverride(e.target.checked)}
                  className="w-4 h-4"
                />
                Manual Override
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-2">
                  Urgency: {scores.urgency}/10
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={scores.urgency}
                  onChange={(e) => setScores({ ...scores, urgency: parseInt(e.target.value) })}
                  disabled={!manualOverride}
                  className="w-full accent-red-500"
                />
              </div>
              <div>
                <label className="block text-sm mb-2">
                  Importance: {scores.importance}/10
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={scores.importance}
                  onChange={(e) => setScores({ ...scores, importance: parseInt(e.target.value) })}
                  disabled={!manualOverride}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <div className="mt-3 text-sm text-slate-300">
              <strong>Predicted Category:</strong> {categoryLabels[determineCategory(scores.urgency, scores.importance)]}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addTask()}
            placeholder="Enter task description..."
            className="flex-1 px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={addTask}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors"
          >
            Add Task
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 aspect-[1/1] lg:aspect-[2/1]">
        <div className={`${categoryColors['urgent-important']} bg-opacity-10 border-4 border-red-500 rounded-xl p-4 flex flex-col`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg text-red-400">URGENT & IMPORTANT</h3>
            <span className="text-sm bg-red-500 bg-opacity-30 px-2 py-1 rounded">DO FIRST</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {getCategoryTasks('urgent-important').map(task => (
              <TaskCard key={task.id} task={task} />
            ))}
            {getCategoryTasks('urgent-important').length === 0 && (
              <p className="text-slate-400 text-sm italic">No tasks</p>
            )}
          </div>
        </div>

        <div className={`${categoryColors['not-urgent-important']} bg-opacity-10 border-4 border-amber-500 rounded-xl p-4 flex flex-col`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg text-amber-400">NOT URGENT & IMPORTANT</h3>
            <span className="text-sm bg-amber-500 bg-opacity-30 px-2 py-1 rounded">SCHEDULE</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {getCategoryTasks('not-urgent-important').map(task => (
              <TaskCard key={task.id} task={task} />
            ))}
            {getCategoryTasks('not-urgent-important').length === 0 && (
              <p className="text-slate-400 text-sm italic">No tasks</p>
            )}
          </div>
        </div>

        <div className={`${categoryColors['urgent-not-important']} bg-opacity-10 border-4 border-blue-500 rounded-xl p-4 flex flex-col`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg text-blue-400">URGENT & NOT IMPORTANT</h3>
            <span className="text-sm bg-blue-500 bg-opacity-30 px-2 py-1 rounded">DELEGATE</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {getCategoryTasks('urgent-not-important').map(task => (
              <TaskCard key={task.id} task={task} />
            ))}
            {getCategoryTasks('urgent-not-important').length === 0 && (
              <p className="text-slate-400 text-sm italic">No tasks</p>
            )}
          </div>
        </div>

        <div className={`${categoryColors['not-urgent-not-important']} bg-opacity-10 border-4 border-emerald-500 rounded-xl p-4 flex flex-col`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg text-emerald-400">NOT URGENT & NOT IMPORTANT</h3>
            <span className="text-sm bg-emerald-500 bg-opacity-30 px-2 py-1 rounded">ELIMINATE</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {getCategoryTasks('not-urgent-not-important').map(task => (
              <TaskCard key={task.id} task={task} />
            ))}
            {getCategoryTasks('not-urgent-not-important').length === 0 && (
              <p className="text-slate-400 text-sm italic">No tasks</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
