import data from "@/generated/menus.json";
import type { MenuData } from "@/types/menu";
import { resolveBattles } from "@/lib/battles";
import type { MenuLite } from "@/lib/find";
import { BATTLES } from "../../config/battles";
import HomeScreen from "@/components/HomeScreen";

const { menus, isSample } = data as MenuData;
const battles = resolveBattles(BATTLES, menus);
// 빠른 찾기에서 비교 카드가 없을 때 쓰는 메뉴 목록 (열량을 아는 것만, 필요한 칸만)
const menuLite: MenuLite[] = menus.flatMap((m) => (m.kcal == null ? [] : [{ id: m.id, brand: m.brand, name: m.name, category: m.category, kcal: m.kcal, basis: m.basis }]));

export default function Home() {
  return <HomeScreen battles={battles} menus={menuLite} isSample={isSample} />;
}
