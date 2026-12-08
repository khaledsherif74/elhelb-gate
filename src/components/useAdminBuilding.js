import { useSelector } from "react-redux";
import { useGetBuildingsQuery } from "../app/api";

export default function useAdminBuilding() {
  const { data: buildings = [], isLoading } = useGetBuildingsQuery();
  const chosen = useSelector((s) => s.ui.adminBuildingId);
  const building =
    buildings.find((b) => b.id === chosen) || buildings[0] || null;
  return { buildings, building, buildingId: building?.id, isLoading };
}
