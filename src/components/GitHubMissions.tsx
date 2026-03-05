'use client';

import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { GitPullRequest, ExternalLink, Check, AlertCircle, Loader2 } from 'lucide-react';
import type { GitHubIssue } from '@/types';

interface GitHubIssueResponse {
  id: number;
  number: number;
  title: string;
  labels: { name: string }[];
  state: string;
  html_url: string;
}

export default function GitHubMissions() {
  const { user, githubIssues, setGithubIssues, completeMission, addResources, missions, setMissions } = useGameStore();
  const [loading, setLoading] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<GitHubIssue | null>(null);
  
  const fetchGitHubIssues = async () => {
    if (!user) return;
    
    setLoading(true);
    
    try {
      const response = await fetch(`https://api.github.com/search/issues?q=author:${user.username}+is:issue+state:open&per_page=20`);
      
      if (response.ok) {
        const data = await response.json();
        const issues: GitHubIssue[] = data.items.map((issue: GitHubIssueResponse) => ({
          id: issue.id,
          number: issue.number,
          title: issue.title,
          labels: issue.labels.map((l) => l.name),
          state: issue.state,
          html_url: issue.html_url,
        }));
        
        setGithubIssues(issues);
        
        const newMissions = issues.slice(0, 5).map((issue) => {
          const difficulty = getDifficultyFromLabels(issue.labels);
          const reward = getRewardFromDifficulty(difficulty);
          
          return {
            id: `issue-${issue.number}`,
            title: issue.title,
            description: `Resolve GitHub Issue #${issue.number}`,
            difficulty,
            reward,
            requirement: 1,
            completed: false,
            type: 'github_issue' as const,
            issueUrl: issue.html_url,
          };
        });
        
        setMissions([...missions.filter((m) => m.type !== 'github_issue'), ...newMissions]);
      }
    } catch (error) {
      console.error('Error fetching GitHub issues:', error);
    }
    
    setLoading(false);
  };
  
  const getDifficultyFromLabels = (labels: string[]): 'easy' | 'medium' | 'hard' => {
    const labelLower = labels.map((l) => l.toLowerCase());
    
    if (labelLower.includes('bug') || labelLower.includes('critical') || labelLower.includes('high-priority')) {
      return 'hard';
    }
    if (labelLower.includes('enhancement') || labelLower.includes('feature')) {
      return 'medium';
    }
    return 'easy';
  };
  
  const getRewardFromDifficulty = (difficulty: 'easy' | 'medium' | 'hard'): number => {
    switch (difficulty) {
      case 'hard': return 100;
      case 'medium': return 50;
      case 'easy': return 25;
    }
  };
  
  const getDifficultyColor = (difficulty: 'easy' | 'medium' | 'hard'): string => {
    switch (difficulty) {
      case 'hard': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'easy': return 'bg-green-500/20 text-green-400 border-green-500/30';
    }
  };
  
  const handleCompleteMission = (issueNumber: number) => {
    const mission = missions.find((m) => m.id === `issue-${issueNumber}`);
    if (!mission || mission.completed) return;
    
    completeMission(mission.id);
    addResources(mission.reward);
    setSelectedIssue(null);
  };
  
  return (
    <div className="h-full flex flex-col bg-gray-900 p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <GitPullRequest className="w-5 h-5 text-purple-400" />
          GitHub Issues
        </h2>
        <button
          onClick={fetchGitHubIssues}
          disabled={loading || !user}
          className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {loading ? 'Loading...' : 'Fetch Issues'}
        </button>
      </div>
      
      {!user && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>Login with GitHub to see your issues</p>
          </div>
        </div>
      )}
      
      {user && githubIssues.length === 0 && !loading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <GitPullRequest className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No open issues found</p>
            <p className="text-sm mt-1">Click &quot;Fetch Issues&quot; to load them</p>
          </div>
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto space-y-3">
        {githubIssues.map((issue) => {
          const mission = missions.find((m) => m.id === `issue-${issue.number}`);
          const difficulty = mission?.difficulty || getDifficultyFromLabels(issue.labels);
          
          return (
            <div
              key={issue.id}
              className="bg-gray-800 border border-gray-700 hover:border-purple-500 rounded-xl p-4 cursor-pointer transition-all"
              onClick={() => setSelectedIssue(issue)}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-purple-400 font-mono text-sm">#{issue.number}</span>
                    {mission?.completed && (
                      <span className="flex items-center gap-1 text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">
                        <Check className="w-3 h-3" /> Completed
                      </span>
                    )}
                  </div>
                  <h3 className="text-white font-medium">{issue.title}</h3>
                </div>
                <span className={`text-xs px-2 py-1 rounded border ${getDifficultyColor(difficulty)}`}>
                  {difficulty}
                </span>
              </div>
              
              {issue.labels.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {issue.labels.slice(0, 4).map((label) => (
                    <span
                      key={label}
                      className="text-xs px-2 py-0.5 bg-gray-700 text-gray-300 rounded"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              )}
              
              {mission && (
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-700">
                  <span className="text-yellow-400 font-medium">{mission.reward} 💎 reward</span>
                  {!mission.completed && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCompleteMission(issue.number);
                      }}
                      className="px-3 py-1 bg-green-600 hover:bg-green-500 rounded text-sm text-white font-medium"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {selectedIssue && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setSelectedIssue(null)}>
          <div className="bg-gray-900 border border-purple-500/30 rounded-2xl p-6 w-[500px] max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Issue #{selectedIssue.number}</h3>
              <a
                href={selectedIssue.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-purple-400 hover:text-purple-300"
              >
                Open on GitHub <ExternalLink className="w-4 h-4" />
              </a>
            </div>
            
            <h4 className="text-lg text-white mb-4">{selectedIssue.title}</h4>
            
            {selectedIssue.labels.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {selectedIssue.labels.map((label) => (
                  <span key={label} className="text-xs px-2 py-1 bg-gray-700 text-gray-300 rounded">
                    {label}
                  </span>
                ))}
              </div>
            )}
            
            <div className="border-t border-gray-800 pt-4 mt-4">
              <p className="text-gray-400 text-sm mb-4">
                Complete this issue on GitHub to earn rewards in the game!
              </p>
              
              {missions.find((m) => m.id === `issue-${selectedIssue.number}`) && (
                <button
                  onClick={() => handleCompleteMission(selectedIssue.number)}
                  className="w-full py-3 bg-green-600 hover:bg-green-500 rounded-xl text-white font-bold"
                >
                  Claim Reward
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
