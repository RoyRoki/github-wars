import Game from '@/components/Game';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'GitHub Wars - Build & Battle',
  description: 'A 3D strategy game where your GitHub profile becomes your base',
};

export default function Home() {
  return <Game />;
}
