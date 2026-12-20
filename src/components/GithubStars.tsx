import React from 'react';
import { useGithubStars } from '../hooks/useGithubStars';
import { StarIcon } from './ui/Icons';

interface GithubStarsProps {
  githubUrl: string | undefined;
  className?: string;
}

const GithubStars: React.FC<GithubStarsProps> = ({ githubUrl, className = '' }) => {
  const { stars, loading } = useGithubStars(githubUrl);

  if (!stars || stars === 0 || loading) {
    return null;
  }

  return (
    <span className={`mono inline-flex items-center gap-1 text-[11px] leading-none text-fg-muted ${className}`}>
      <StarIcon />
      <span>{stars.toLocaleString()}</span>
    </span>
  );
};

export default GithubStars;
