export function useSorachAccess() {
  // До чтения localStorage не показываем ни предупреждение, ни ролики.
  return useState<boolean | null>('sorach:accepted', () => null)
}
