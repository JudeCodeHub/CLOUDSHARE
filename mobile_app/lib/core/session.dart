import 'package:flutter_riverpod/flutter_riverpod.dart';

// Counts the times the server said the login is over
class SessionEnded extends Notifier<int> {
  @override
  int build() => 0;

  void report() => state++;
}

final sessionEndedProvider = NotifierProvider<SessionEnded, int>(
  SessionEnded.new,
);
