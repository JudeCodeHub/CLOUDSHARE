const _units = ['B', 'KB', 'MB', 'GB', 'TB'];
const _months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Such as "860 KB" or "2.4 MB"; 1 KB is 1024 bytes, as on the website
String formatSize(int bytes) {
  var value = bytes.toDouble();
  var unit = 0;
  // 1023.6 KB would round to "1024 KB", so it moves up too
  while (value >= 1023.5 && unit < _units.length - 1) {
    value /= 1024;
    unit++;
  }
  // One decimal only for small numbers, and never ".0"
  var text = value.toStringAsFixed(value < 9.95 ? 1 : 0);
  if (text.endsWith('.0')) text = text.substring(0, text.length - 2);
  return '$text ${_units[unit]}';
}

// "Today", "Yesterday", "12 Dec", or "12 Dec 2025" for another year
String formatDate(DateTime date, {DateTime? now}) {
  final day = date.toLocal();
  final today = (now ?? DateTime.now()).toLocal();
  // Counted in UTC, where no day is shorter because of a clock change
  final daysAgo = DateTime.utc(
    today.year,
    today.month,
    today.day,
  ).difference(DateTime.utc(day.year, day.month, day.day)).inDays;

  if (daysAgo == 0) return 'Today';
  if (daysAgo == 1) return 'Yesterday';
  final short = '${day.day} ${_months[day.month - 1]}';
  return day.year == today.year ? short : '$short ${day.year}';
}

// How long something plays, such as "0:41" or "1:02:05"
String formatDuration(Duration duration) {
  String two(int number) => '$number'.padLeft(2, '0');
  final hours = duration.inHours;
  final minutes = duration.inMinutes % 60;
  final seconds = two(duration.inSeconds % 60);
  return hours > 0 ? '$hours:${two(minutes)}:$seconds' : '$minutes:$seconds';
}

// The day and time, such as "12 Dec 2026, 09:05"
String formatDateTime(DateTime date) {
  String two(int number) => '$number'.padLeft(2, '0');
  final local = date.toLocal();
  return '${local.day} ${_months[local.month - 1]} ${local.year}, '
      '${two(local.hour)}:${two(local.minute)}';
}
