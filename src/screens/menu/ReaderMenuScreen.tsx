/**
 * The Reader_Menu_Screen (`#menu`, screen 20; 39.1 to 39.3, 17.9): the Reader_Screen zoomed out, its
 * pages shrunk in place between the menu's top row and its track and actions (`MenuChrome`). A tap on
 * the pages or a flick down zooms back in to the page.
 */
import { ReaderScreen } from '../reader/ReaderScreen';

export function ReaderMenuScreen() {
  return <ReaderScreen startZoomed />;
}
