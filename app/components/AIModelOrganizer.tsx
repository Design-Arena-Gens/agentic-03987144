'use client';

import { useState, useEffect, useRef } from 'react';
import { Download, Upload, FileText, Database, Save, Trash2 } from 'lucide-react';

interface AIModel {
  id: string;
  name: string;
  instructionalRuleset: string;
  knowledgeBase: string;
  createdAt: string;
  updatedAt: string;
}

interface KnowledgeChunk {
  id: string;
  content: string;
  metadata: {
    chunkIndex: number;
    totalChunks: number;
    charCount: number;
    timestamp: string;
  };
}

const STORAGE_KEY = 'ai-models';
const CHUNK_SIZE = 1000;

export default function AIModelOrganizer() {
  const [models, setModels] = useState<AIModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [modelName, setModelName] = useState('');
  const [instructionalRuleset, setInstructionalRuleset] = useState('');
  const [knowledgeBase, setKnowledgeBase] = useState('');
  const [exportFormat, setExportFormat] = useState<'json' | 'jsonl'>('json');
  const irFileInputRef = useRef<HTMLInputElement>(null);
  const kcsFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setModels(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(models));
  }, [models]);

  useEffect(() => {
    if (selectedModel) {
      const model = models.find(m => m.id === selectedModel);
      if (model) {
        setModelName(model.name);
        setInstructionalRuleset(model.instructionalRuleset);
        setKnowledgeBase(model.knowledgeBase);
      }
    }
  }, [selectedModel, models]);

  const convertToMarkdown = (text: string): string => {
    let markdown = text;

    const lines = markdown.split('\n');
    const processedLines = lines.map(line => {
      const trimmed = line.trim();

      if (trimmed.startsWith('# ')) return line;
      if (trimmed.startsWith('## ')) return line;
      if (trimmed.startsWith('### ')) return line;

      if (trimmed.match(/^[A-Z\s]+:$/)) {
        return `## ${trimmed}`;
      }

      if (trimmed.match(/^-\s/) || trimmed.match(/^\*\s/) || trimmed.match(/^\d+\.\s/)) {
        return line;
      }

      if (trimmed.length > 0 && !line.startsWith(' ') && !line.startsWith('\t')) {
        const nextLine = lines[lines.indexOf(line) + 1];
        if (nextLine && nextLine.trim().length > 0) {
          return line;
        }
      }

      return line;
    });

    markdown = processedLines.join('\n');

    markdown = markdown.replace(/\*\*(.+?)\*\*/g, '**$1**');
    markdown = markdown.replace(/_(.+?)_/g, '*$1*');
    markdown = markdown.replace(/`(.+?)`/g, '`$1`');

    return markdown;
  };

  const chunkKnowledge = (text: string): KnowledgeChunk[] => {
    const chunks: KnowledgeChunk[] = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

    let currentChunk = '';
    let chunkIndex = 0;

    sentences.forEach(sentence => {
      if ((currentChunk + sentence).length > CHUNK_SIZE && currentChunk.length > 0) {
        chunks.push({
          id: `chunk-${Date.now()}-${chunkIndex}`,
          content: currentChunk.trim(),
          metadata: {
            chunkIndex,
            totalChunks: 0,
            charCount: currentChunk.length,
            timestamp: new Date().toISOString(),
          },
        });
        currentChunk = sentence;
        chunkIndex++;
      } else {
        currentChunk += sentence;
      }
    });

    if (currentChunk.trim().length > 0) {
      chunks.push({
        id: `chunk-${Date.now()}-${chunkIndex}`,
        content: currentChunk.trim(),
        metadata: {
          chunkIndex,
          totalChunks: 0,
          charCount: currentChunk.length,
          timestamp: new Date().toISOString(),
        },
      });
    }

    chunks.forEach(chunk => {
      chunk.metadata.totalChunks = chunks.length;
    });

    return chunks;
  };

  const saveModel = () => {
    if (!modelName.trim()) {
      alert('Please enter a model name');
      return;
    }

    const now = new Date().toISOString();
    const processedIR = convertToMarkdown(instructionalRuleset);

    if (selectedModel) {
      setModels(models.map(m =>
        m.id === selectedModel
          ? { ...m, name: modelName, instructionalRuleset: processedIR, knowledgeBase, updatedAt: now }
          : m
      ));
    } else {
      const newModel: AIModel = {
        id: Date.now().toString(),
        name: modelName,
        instructionalRuleset: processedIR,
        knowledgeBase,
        createdAt: now,
        updatedAt: now,
      };
      setModels([...models, newModel]);
      setSelectedModel(newModel.id);
    }
  };

  const deleteModel = () => {
    if (selectedModel && confirm('Are you sure you want to delete this model?')) {
      setModels(models.filter(m => m.id !== selectedModel));
      setSelectedModel(null);
      setModelName('');
      setInstructionalRuleset('');
      setKnowledgeBase('');
    }
  };

  const newModel = () => {
    setSelectedModel(null);
    setModelName('');
    setInstructionalRuleset('');
    setKnowledgeBase('');
  };

  const exportModel = () => {
    if (!selectedModel) return;

    const model = models.find(m => m.id === selectedModel);
    if (!model) return;

    const chunks = chunkKnowledge(model.knowledgeBase);

    const exportData = {
      model: {
        name: model.name,
        instructionalRuleset: model.instructionalRuleset,
        createdAt: model.createdAt,
        updatedAt: model.updatedAt,
      },
      knowledgeBase: {
        format: exportFormat,
        chunks,
      },
    };

    let content: string;
    let filename: string;

    if (exportFormat === 'jsonl') {
      const lines = chunks.map(chunk => JSON.stringify(chunk));
      content = lines.join('\n');
      filename = `${model.name.replace(/\s+/g, '-')}-knowledge.jsonl`;

      const blob = new Blob([content], { type: 'application/jsonl' });
      downloadFile(blob, filename);

      const irBlob = new Blob([model.instructionalRuleset], { type: 'text/markdown' });
      downloadFile(irBlob, `${model.name.replace(/\s+/g, '-')}-ruleset.md`);
    } else {
      content = JSON.stringify(exportData, null, 2);
      filename = `${model.name.replace(/\s+/g, '-')}-complete.json`;

      const blob = new Blob([content], { type: 'application/json' });
      downloadFile(blob, filename);
    }
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (file: File, type: 'ir' | 'kcs') => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (type === 'ir') {
        setInstructionalRuleset(content);
      } else {
        try {
          if (file.name.endsWith('.jsonl')) {
            const lines = content.split('\n').filter(line => line.trim());
            const chunks = lines.map(line => JSON.parse(line));
            const reconstructed = chunks.map(chunk => chunk.content).join(' ');
            setKnowledgeBase(reconstructed);
          } else {
            const parsed = JSON.parse(content);
            if (parsed.knowledgeBase?.chunks) {
              const reconstructed = parsed.knowledgeBase.chunks.map((chunk: KnowledgeChunk) => chunk.content).join(' ');
              setKnowledgeBase(reconstructed);
            } else {
              setKnowledgeBase(content);
            }
          }
        } catch {
          setKnowledgeBase(content);
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 rounded-xl p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <select
              value={selectedModel || ''}
              onChange={(e) => setSelectedModel(e.target.value || null)}
              className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg focus:outline-none focus:border-purple-500"
            >
              <option value="">-- New Model --</option>
              {models.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={newModel}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              title="New Model"
            >
              <FileText className="w-5 h-5" />
            </button>
            <button
              onClick={saveModel}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
              title="Save Model"
            >
              <Save className="w-5 h-5" />
            </button>
            {selectedModel && (
              <>
                <button
                  onClick={exportModel}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  title="Export Model"
                >
                  <Download className="w-5 h-5" />
                </button>
                <button
                  onClick={deleteModel}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                  title="Delete Model"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-2">Model Name</label>
          <input
            type="text"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            placeholder="Enter model name..."
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg focus:outline-none focus:border-purple-500"
          />
        </div>

        {selectedModel && (
          <div className="mb-4 p-3 bg-slate-700 rounded-lg">
            <p className="text-sm">
              <strong>Export Format:</strong>
            </p>
            <div className="flex gap-4 mt-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="json"
                  checked={exportFormat === 'json'}
                  onChange={() => setExportFormat('json')}
                  className="w-4 h-4"
                />
                JSON (Complete Package)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="jsonl"
                  checked={exportFormat === 'jsonl'}
                  onChange={() => setExportFormat('jsonl')}
                  className="w-4 h-4"
                />
                JSONL (Separate Files)
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800 rounded-xl p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              Instructional Ruleset (IR)
            </h3>
            <div className="flex gap-2">
              <input
                type="file"
                ref={irFileInputRef}
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'ir')}
                accept=".txt,.md"
                className="hidden"
              />
              <button
                onClick={() => irFileInputRef.current?.click()}
                className="px-3 py-1 text-sm bg-slate-700 hover:bg-slate-600 rounded transition-colors"
                title="Upload IR File"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-sm text-slate-400 mb-3">
            Define your AI model's persona and behavior. Will be converted to Markdown.
          </p>
          <textarea
            value={instructionalRuleset}
            onChange={(e) => setInstructionalRuleset(e.target.value)}
            placeholder="Enter instructional ruleset..."
            className="w-full h-96 px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 font-mono text-sm resize-none"
          />
        </div>

        <div className="bg-slate-800 rounded-xl p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Database className="w-5 h-5 text-purple-400" />
              Knowledge Compendium Synthesis (KCS)
            </h3>
            <div className="flex gap-2">
              <input
                type="file"
                ref={kcsFileInputRef}
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'kcs')}
                accept=".txt,.json,.jsonl"
                className="hidden"
              />
              <button
                onClick={() => kcsFileInputRef.current?.click()}
                className="px-3 py-1 text-sm bg-slate-700 hover:bg-slate-600 rounded transition-colors"
                title="Upload KCS File"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-sm text-slate-400 mb-3">
            Knowledge base content. Will be chunked with metadata on export.
          </p>
          <textarea
            value={knowledgeBase}
            onChange={(e) => setKnowledgeBase(e.target.value)}
            placeholder="Enter knowledge base content..."
            className="w-full h-96 px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg focus:outline-none focus:border-purple-500 font-mono text-sm resize-none"
          />
        </div>
      </div>

      {knowledgeBase && (
        <div className="bg-slate-800 rounded-xl p-6 shadow-2xl">
          <h4 className="font-semibold mb-3">Knowledge Base Preview</h4>
          <p className="text-sm text-slate-400">
            Chunks: {chunkKnowledge(knowledgeBase).length} |
            Total Characters: {knowledgeBase.length} |
            Avg Chunk Size: {Math.round(knowledgeBase.length / chunkKnowledge(knowledgeBase).length)}
          </p>
        </div>
      )}
    </div>
  );
}
