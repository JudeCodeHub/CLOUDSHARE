import 'package:flutter_riverpod/misc.dart';

import '../search/search_results.dart';
import '../shares/shares.dart';
import '../trash/trash_contents.dart';
import 'drive_contents.dart';
import 'folder_path.dart';

// Loads again everything that shows files or folders, after they changed
void refreshItems(void Function(ProviderOrFamily) invalidate) {
  invalidate(driveProvider);
  invalidate(folderPathProvider);
  invalidate(trashProvider);
  invalidate(searchProvider);
  invalidate(sharesProvider);
}
