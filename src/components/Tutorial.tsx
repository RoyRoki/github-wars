'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, Star, Sword, Users, ChevronRight, X } from 'lucide-react';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  action?: string;
}

interface TutorialProps {
  isOpen: boolean;
  onClose: () => void;
}

const tutorialSteps: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to GitHub Wars!',
    description: 'Build your base, attack others, and become the ultimate developer warrior!',
    icon: <Rocket className="w-12 h-12 text-purple-400" />,
    action: 'Start',
  },
  {
    id: 'base',
    title: 'Your Base',
    description: 'Your GitHub repositories become buildings. The more repos, the stronger your base!',
    icon: <Star className="w-12 h-12 text-yellow-400" />,
    action: 'Next',
  },
  {
    id: 'battle',
    title: 'Battle System',
    description: 'Deploy units to attack enemy bases. Destroy all buildings to win!',
    icon: <Sword className="w-12 h-12 text-red-400" />,
    action: 'Next',
  },
  {
    id: 'clan',
    title: 'Join a Clan',
    description: 'Team up with other developers. Fight together in clan wars!',
    icon: <Users className="w-12 h-12 text-blue-400" />,
    action: 'Next',
  },
  {
    id: 'events',
    title: 'Events',
    description: 'Participate in weekly events for exclusive rewards and glory!',
    icon: <Sword className="w-12 h-12 text-orange-400" />,
    action: "Let's Go!",
  },
];

export default function Tutorial({ isOpen, onClose }: TutorialProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isComplete] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('githubwars_tutorial_complete');
    }
    return false;
  });

  useEffect(() => {
    if (isComplete && isOpen) {
      onClose();
    }
  }, [isComplete, isOpen, onClose]);

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      localStorage.setItem('githubwars_tutorial_complete', 'true');
      onClose();
    }
  };

  const handleSkip = () => {
    localStorage.setItem('githubwars_tutorial_complete', 'true');
    onClose();
  };

  if (!isOpen || isComplete) return null;

  const step = tutorialSteps[currentStep];
  const progress = ((currentStep + 1) / tutorialSteps.length) * 100;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 border border-purple-500/30 rounded-2xl p-8 max-w-md w-full relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10" />
          
          <button
            onClick={handleSkip}
            className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-800">
            <motion.div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <div className="relative">
            <motion.div
              key={currentStep}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-center mb-6"
            >
              <div className="flex justify-center mb-4">{step.icon}</div>
              <h2 className="text-2xl font-bold text-white mb-2">{step.title}</h2>
              <p className="text-gray-400">{step.description}</p>
            </motion.div>

            <div className="flex justify-center gap-2 mb-6">
              {tutorialSteps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index <= currentStep ? 'bg-purple-500' : 'bg-gray-700'
                  }`}
                />
              ))}
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={handleSkip}
                className="text-gray-500 hover:text-white text-sm transition-colors"
              >
                Skip
              </button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-xl"
              >
                {step.action}
                <ChevronRight className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function useTutorial() {
  const [showTutorial, setShowTutorial] = useState(false);
  const [hasSeenTutorial, setHasSeenTutorial] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('githubwars_tutorial_complete');
    }
    return false;
  });

  useEffect(() => {
    if (!hasSeenTutorial) {
      const timer = setTimeout(() => setShowTutorial(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [hasSeenTutorial]);

  const resetTutorial = () => {
    localStorage.removeItem('githubwars_tutorial_complete');
    setShowTutorial(true);
    setHasSeenTutorial(false);
  };

  return { showTutorial, setShowTutorial, hasSeenTutorial, resetTutorial };
}
