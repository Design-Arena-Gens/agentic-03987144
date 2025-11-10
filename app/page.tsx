'use client';

import { useState } from 'react';
import EisenhowerMatrix from './components/EisenhowerMatrix';
import AIModelOrganizer from './components/AIModelOrganizer';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'tasks' | 'ai'>('tasks');

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <div className="container mx-auto p-4 md:p-6 max-w-7xl">
        <h1 className="text-3xl md:text-4xl font-bold text-center mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Task Tracker & AI Model Organizer
        </h1>

        <div className="flex gap-4 mb-6 justify-center">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'tasks'
                ? 'bg-blue-600 shadow-lg shadow-blue-500/50'
                : 'bg-slate-700 hover:bg-slate-600'
            }`}
          >
            Eisenhower Matrix
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'ai'
                ? 'bg-purple-600 shadow-lg shadow-purple-500/50'
                : 'bg-slate-700 hover:bg-slate-600'
            }`}
          >
            AI Model Organizer
          </button>
        </div>

        {activeTab === 'tasks' ? <EisenhowerMatrix /> : <AIModelOrganizer />}
      </div>
    </main>
  );
}
