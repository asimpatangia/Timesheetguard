
import React, { useState, useRef } from 'react';
import { Mic, Video, Send, X, Loader2, AlertTriangle } from 'lucide-react';
import { processIncidentVoice } from '../services/geminiService';
import { IncidentReport, ReportStatus } from '../types';

interface IncidentReportFormProps {
  userId: string;
  towerId: string;
  currentLocation: { lat: number; lng: number };
  onClose: () => void;
  onSubmit: (report: IncidentReport) => void;
}

const IncidentReportForm: React.FC<IncidentReportFormProps> = ({ 
  userId, towerId, currentLocation, onClose, onSubmit 
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [comment, setComment] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      // Simulate speech-to-text processing using Gemini
      const analysis = await processIncidentVoice(undefined, comment);
      
      const newReport: IncidentReport = {
        id: `REP-${Date.now()}`,
        userId,
        towerId,
        timestamp: Date.now(),
        location: currentLocation,
        transcriptionText: analysis.transcription,
        comment: comment,
        status: ReportStatus.OPEN
      };

      onSubmit(newReport);
      onClose();
    } catch (err) {
      alert("Failed to submit report. Check network.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <AlertTriangle className="text-orange-500" />
            Report Site Issue
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Detailed Description</label>
            <textarea
              className="w-full min-h-[120px] p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
              placeholder="What did you observe at the site? Use voice below for faster reporting..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setIsRecording(!isRecording)}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                isRecording 
                  ? 'bg-red-50 border-red-500 text-red-600 animate-pulse' 
                  : 'bg-gray-50 border-gray-100 text-gray-600 hover:border-blue-400'
              }`}
            >
              <Mic className="w-8 h-8 mb-2" />
              <span className="text-xs font-bold uppercase">{isRecording ? 'Stop Recording' : 'Voice Memo'}</span>
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-4 bg-gray-50 border-2 border-gray-100 text-gray-600 rounded-xl hover:border-blue-400 transition-all"
            >
              <Video className="w-8 h-8 mb-2" />
              <span className="text-xs font-bold uppercase">
                {videoFile ? 'Video Ready' : 'Record Video'}
              </span>
              <input 
                type="file" 
                accept="video/*" 
                capture="environment" 
                className="hidden" 
                ref={videoInputRef}
                onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              />
            </button>
          </div>

          {videoFile && (
            <div className="p-3 bg-blue-50 text-blue-700 rounded-lg text-sm flex items-center gap-2">
              <Video className="w-4 h-4" />
              Attached: {videoFile.name}
            </div>
          )}

          <button
            type="submit"
            disabled={isProcessing}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 text-lg shadow-lg shadow-blue-200 transition-all active:scale-95"
          >
            {isProcessing ? (
              <>
                <Loader2 className="animate-spin w-6 h-6" />
                Processing Report...
              </>
            ) : (
              <>
                <Send className="w-6 h-6" />
                Submit Incident Report
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default IncidentReportForm;
