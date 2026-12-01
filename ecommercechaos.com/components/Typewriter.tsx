'use client';

import { useEffect, useState } from 'react';

interface TypewriterProps {
  strings: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseTime?: number;
  className?: string;
}

export function Typewriter({ 
  strings, 
  typingSpeed = 100, 
  deletingSpeed = 50, 
  pauseTime = 2000,
  className = ''
}: TypewriterProps) {
  const [currentStringIndex, setCurrentStringIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (strings.length === 0) return;

    const currentString = strings[currentStringIndex];
    
    if (isPaused) {
      const pauseTimeout = setTimeout(() => {
        setIsPaused(false);
        setIsDeleting(true);
      }, pauseTime);
      return () => clearTimeout(pauseTimeout);
    }

    if (isDeleting) {
      if (currentText === '') {
        setIsDeleting(false);
        setCurrentStringIndex((prev) => (prev + 1) % strings.length);
        return;
      }
      const deleteTimeout = setTimeout(() => {
        setCurrentText(currentText.slice(0, -1));
      }, deletingSpeed);
      return () => clearTimeout(deleteTimeout);
    }

    if (currentText === currentString) {
      setIsPaused(true);
      return;
    }

    const typeTimeout = setTimeout(() => {
      setCurrentText(currentString.slice(0, currentText.length + 1));
    }, typingSpeed);

    return () => clearTimeout(typeTimeout);
  }, [currentText, currentStringIndex, isDeleting, isPaused, strings, typingSpeed, deletingSpeed, pauseTime]);

  return (
    <div className={className}>
      <span className="text-indigo-600">{currentText}</span>
      <span className="animate-pulse">|</span>
    </div>
  );
}

