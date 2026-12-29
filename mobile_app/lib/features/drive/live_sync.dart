import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:socket_io_client/socket_io_client.dart' as socket_io;

import '../../core/api_client.dart';
import '../../core/cookie_store.dart';
import '../auth/current_user.dart';
import 'refresh_items.dart';

// Listens for the server saying that something changed; call the result to stop
VoidCallback connectLive(String server, String cookie, VoidCallback onChanged) {
  final socket = socket_io.io(
    server,
    socket_io.OptionBuilder()
        .setPath('/api/socket.io')
        .setTransports(['websocket'])
        .setExtraHeaders({'cookie': cookie})
        .enableForceNew()
        .disableAutoConnect()
        .build(),
  );
  var wasConnected = false;
  socket
    ..on('changed', (_) => onChanged())
    ..onConnect((_) {
      // Anything could have changed while the connection was lost
      if (wasConnected) onChanged();
      wasConnected = true;
    })
    ..connect();
  return socket.dispose;
}

// Keeps the lists up to date with the website while the app is in front
class LiveSync extends ConsumerStatefulWidget {
  const LiveSync({super.key, required this.child});

  final Widget child;

  @override
  ConsumerState<LiveSync> createState() => _LiveSyncState();
}

class _LiveSyncState extends ConsumerState<LiveSync> {
  late final AppLifecycleListener _lifecycle;
  VoidCallback? _disconnect;
  Timer? _wait;
  String? _userId;
  // Only the newest connection attempt may finish
  int _attempt = 0;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onHide: _stop,
      onShow: () {
        if (_userId == null) return;
        _changed();
        _start();
      },
    );
    ref.listenManual(currentUserProvider.select((user) => user.value?.id), (
      _,
      id,
    ) {
      _userId = id;
      id == null ? _stop() : _start();
    }, fireImmediately: true);
  }

  Future<void> _start() async {
    _stop();
    final attempt = _attempt;
    final server = ref.read(apiClientProvider).options.baseUrl;
    final url = Uri.parse(server);
    final cookies = await ref.read(cookieJarProvider).loadForRequest(url);
    if (!mounted || attempt != _attempt) return;
    _disconnect = connectLive(
      url.origin,
      [for (final cookie in cookies) '${cookie.name}=${cookie.value}']
          .join('; '),
      _changed,
    );
  }

  void _stop() {
    _attempt++;
    _disconnect?.call();
    _disconnect = null;
  }

  // Several changes close together reload once
  void _changed() {
    _wait?.cancel();
    _wait = Timer(const Duration(milliseconds: 500), () {
      refreshItems(ref.invalidate);
      ref.read(currentUserProvider.notifier).refresh();
    });
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    _wait?.cancel();
    _stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
