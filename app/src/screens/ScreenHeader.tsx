export function ScreenHeader({ path, title }: { path: string; title: string }) {
  return (
    <header class="screen-header">
      <p class="screen-header__path">{path}</p>
      <h1 class="screen-header__title">{title}</h1>
    </header>
  );
}
