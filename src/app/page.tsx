import data from "@/generated/menus.json";
import type { MenuData } from "@/types/menu";
import { scoreMenus } from "@/lib/compare";
import { resolveBattles } from "@/lib/battles";
import { BATTLES } from "../../config/battles";
import SearchScreen from "@/components/SearchScreen";

const { menus, baselines, isSample } = data as MenuData;
const scored = scoreMenus(menus, baselines);
const categories = [...new Set(menus.map((m) => m.category))];
const battles = resolveBattles(BATTLES, menus);

export default function Home() {
  return <SearchScreen battles={battles} menus={scored} categories={categories} isSample={isSample} />;
}
