import '../../core/format.dart';
import '../auth/user.dart';
import 'picked_file.dart';

const _mb = 1024 * 1024;

// The biggest file each plan takes; the same as the server
const _maxFileSize = {
  'free': 100 * _mb,
  'standard': 500 * _mb,
  'pro': 2048 * _mb,
};

// Why the file can't be uploaded, or null if it can be tried
String? checkLimits(PickedFile file, User? user) {
  if (user == null) return null;

  final biggest = _maxFileSize[user.plan];
  if (biggest != null && file.size > biggest) {
    return 'Too big for your plan (${formatSize(biggest)})';
  }
  final free = user.storageLimit - user.storageUsed;
  if (file.size > free) {
    return 'Not enough storage space '
        '(${formatSize(free < 0 ? 0 : free)} free)';
  }
  return null;
}
