import { HomeScreen } from '@/components/home/HomeScreen'
import { getGameSettings } from '@/lib/settings'

export default async function HomePage() {
  const { round } = await getGameSettings()
  return <HomeScreen round={round} />
}
