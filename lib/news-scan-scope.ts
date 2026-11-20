export type NewsScanScope = "Estero" | "Italia";
// Stable slots: :00/:10/... foreign, :05/:15/... Italian. Retries keep the same scope.
export function newsScanScopeAt(checkedAt: number): NewsScanScope {
  return Math.floor(checkedAt / (5 * 60 * 1000)) % 2 === 0 ? "Estero" : "Italia";
}
