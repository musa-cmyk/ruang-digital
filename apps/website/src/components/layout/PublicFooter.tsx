export function PublicFooter() {
  return (
    <footer data-website-slot="footer">
      <p>&copy; {new Date().getFullYear()} Ruang Digital. All rights reserved.</p>
    </footer>
  );
}
