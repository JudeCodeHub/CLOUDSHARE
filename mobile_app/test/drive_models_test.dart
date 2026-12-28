import 'package:cloudshare/features/drive/drive_file.dart';
import 'package:cloudshare/features/drive/drive_folder.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('reads a folder from My Drive', () {
    final folder = DriveFolder.fromJson({
      'id': 'f1',
      'name': 'Work',
      'icon': 'Briefcase',
      'color': 'amber',
      'parent_id': null,
      'created_at': '2026-12-01T10:30:00.000Z',
    });

    expect(folder.name, 'Work');
    expect(folder.color, 'amber');
    expect(folder.parentId, isNull);
    expect(folder.createdAt, DateTime.utc(2026, 12, 1, 10, 30));
  });

  test('reads a file with a thumbnail', () {
    final file = DriveFile.fromJson({
      'id': 'a1',
      'name': 'beach.jpg',
      'mime_type': 'image/jpeg',
      'size': 2400000,
      'folder_id': 'f1',
      'created_at': '2026-12-01T10:30:00.000Z',
      'thumbnail_url': 'http://localhost:9000/thumb',
      'is_thumbnail_pending': false,
    });

    expect(file.size, 2400000);
    expect(file.folderId, 'f1');
    expect(file.thumbnailUrl, isNotNull);
  });
}
