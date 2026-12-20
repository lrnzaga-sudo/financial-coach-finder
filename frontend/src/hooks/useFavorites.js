import { useSyncExternalStore } from "react";
import * as favorites from "../services/favoritesService.js";

export function useFavorites() {
  const snap = useSyncExternalStore(favorites.subscribe, favorites.getSnapshot, favorites.getSnapshot);
  return {
    items: snap.items, // [{ coachId, savedAt }], newest first
    count: snap.items.length,
    isSaved: (coachId) => snap.ids.has(coachId),
    toggle: favorites.toggleFavorite,
    add: favorites.addFavorite,
    remove: favorites.removeFavorite,
    clear: favorites.clearFavorites,
  };
}
