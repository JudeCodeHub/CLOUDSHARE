import 'package:cloudshare/widgets/app_logo.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('logo takes the given width', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Center(child: AppLogo(width: 100))),
    );

    final size = tester.getSize(find.byType(AppLogo));
    expect(size.width, 100);
    expect(size.height, closeTo(87.55, 0.1));
  });
}
