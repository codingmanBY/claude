import data from "@/generated/menus.json";
import type { MenuData } from "@/types/menu";
import { resolveBattles } from "@/lib/battles";
import { BATTLES } from "../../config/battles";
import HomeScreen from "@/components/HomeScreen";

const { menus, isSample } = data as MenuData;
const battles = resolveBattles(BATTLES, menus);

export default function Home() {
  return <HomeScreen battles={battles} isSample={isSample} />;
}
