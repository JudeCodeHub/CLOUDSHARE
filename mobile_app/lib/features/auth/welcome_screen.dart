import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/router.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_logo.dart';
import 'auth_page.dart';

// The first screen for people who aren't logged in
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      body: SafeArea(
        // Fills the screen, and scrolls when the screen is too short
        child: CustomScrollView(
          slivers: [
            SliverFillRemaining(
              hasScrollBody: false,
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Spacer(),
                    const Center(child: AppLogo(width: 120)),
                    const SizedBox(height: 16),
                    Text(
                      'CloudShare',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Keep your files safe and share them with anyone.',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodyLarge?.copyWith(
                        fontSize: 17,
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const Spacer(),
                    const SizedBox(height: 24),
                    AppButton(
                      label: 'Get started',
                      onPressed: () => context.push(Routes.register),
                    ),
                    const SizedBox(height: 8),
                    AuthSwitchLink(
                      question: 'Have an account?',
                      action: 'Log in',
                      onPressed: () => context.push(Routes.login),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
