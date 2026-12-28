import 'dart:io';

import 'package:cloudshare/core/first_visit.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('remembers a login after the app restarts', () async {
    final folder = await Directory.systemTemp.createTemp('visit');
    addTearDown(() => folder.delete(recursive: true));
    ProviderContainer startApp() => ProviderContainer.test(
      overrides: [
        hasLoggedInProvider.overrideWith(
          () => HasLoggedIn(File('${folder.path}/has_logged_in')),
        ),
      ],
    );

    final first = startApp();
    expect(first.read(hasLoggedInProvider), isFalse);
    first.read(hasLoggedInProvider.notifier).remember();

    expect(startApp().read(hasLoggedInProvider), isTrue);
  });
}
