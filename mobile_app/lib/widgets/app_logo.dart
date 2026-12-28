import 'package:material_ui/material_ui.dart';

// The web app's logo, drawn from the shapes in client/public/logo.svg
class AppLogo extends StatelessWidget {
  const AppLogo({super.key, this.width = 64});

  final double width;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'CloudShare logo',
      image: true,
      child: CustomPaint(
        size: Size(
          width,
          width * _LogoPainter.bounds.height / _LogoPainter.bounds.width,
        ),
        painter: const _LogoPainter(),
      ),
    );
  }
}

class _LogoPainter extends CustomPainter {
  const _LogoPainter();

  // The area of the SVG that the shapes cover
  static const bounds = Rect.fromLTRB(59.64, 42.48, 623.63, 536.24);

  // The same green in light and dark mode
  static const _green = Color(0xFF22C55E);

  static const _shapes = [
    [
      Offset(309.56, 334.98),
      Offset(236.58, 215.54),
      Offset(59.64, 536.24),
      Offset(201.19, 536.24),
    ],
    [
      Offset(324.97, 42.48),
      Offset(260.63, 180.58),
      Offset(476.68, 535.71),
      Offset(623.63, 535.71),
    ],
  ];

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / bounds.width);
    canvas.translate(-bounds.left, -bounds.top);
    final paint = Paint()..color = _green;
    for (final points in _shapes) {
      canvas.drawPath(Path()..addPolygon(points, true), paint);
    }
  }

  @override
  bool shouldRepaint(_LogoPainter oldDelegate) => false;
}
