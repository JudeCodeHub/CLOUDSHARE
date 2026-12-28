import 'package:cloudshare/widgets/app_text_field.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  Widget wrap(Widget child) => MaterialApp(home: Scaffold(body: child));

  testWidgets('password is hidden until the eye is tapped', (tester) async {
    await tester.pumpWidget(
      wrap(const AppTextField(label: 'Password', isPassword: true)),
    );
    bool isHidden() =>
        tester.widget<EditableText>(find.byType(EditableText)).obscureText;

    expect(isHidden(), isTrue);
    await tester.tap(find.byTooltip('Show password'));
    await tester.pump();
    expect(isHidden(), isFalse);
  });

  testWidgets('shows the validator message', (tester) async {
    final form = GlobalKey<FormState>();
    await tester.pumpWidget(
      wrap(
        Form(
          key: form,
          child: AppTextField(label: 'Email', validator: (_) => 'Required'),
        ),
      ),
    );

    form.currentState!.validate();
    await tester.pump();

    expect(find.text('Required'), findsOneWidget);
  });
}
