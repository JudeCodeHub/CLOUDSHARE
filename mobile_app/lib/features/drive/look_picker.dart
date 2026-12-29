import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import 'folder_look.dart';
import 'icon_search.dart';

// A row of the folder colours
class ColorRow extends StatelessWidget {
  const ColorRow({super.key, required this.chosen, required this.onChosen});

  final String chosen;
  final ValueChanged<String> onChosen;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final name in folderColorNames)
            IconButton(
              tooltip: name,
              isSelected: name == chosen,
              onPressed: () => onChosen(name),
              icon: CircleAvatar(
                radius: 15,
                backgroundColor: folderColor(name),
                foregroundColor: Colors.white,
                child: name == chosen
                    ? const Icon(LucideIcons.check, size: 18)
                    : null,
              ),
            ),
        ],
      ),
    );
  }
}

// A search box over all the folder icons
class IconGrid extends StatefulWidget {
  const IconGrid({
    super.key,
    required this.chosen,
    required this.color,
    required this.onChosen,
  });

  final String chosen;
  final Color color;
  final ValueChanged<String> onChosen;

  @override
  State<IconGrid> createState() => _IconGridState();
}

class _IconGridState extends State<IconGrid> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final names = searchIcons(_search);

    return Column(
      spacing: 8,
      children: [
        TextField(
          onChanged: (value) => setState(() => _search = value),
          textInputAction: TextInputAction.search,
          decoration: const InputDecoration(
            hintText: 'Search icons',
            prefixIcon: Icon(LucideIcons.search, size: 20),
          ),
        ),
        SizedBox(
          height: 200,
          child: names.isEmpty
              ? const Center(child: Text('No icons found'))
              : GridView.builder(
                  // A new search starts at the top
                  key: ValueKey(_search),
                  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                    maxCrossAxisExtent: 56,
                  ),
                  itemCount: names.length,
                  itemBuilder: (context, index) => _icon(names[index]),
                ),
        ),
      ],
    );
  }

  Widget _icon(String name) {
    final isChosen = name == widget.chosen;

    return IconButton(
      tooltip: iconLabel(name),
      isSelected: isChosen,
      style: IconButton.styleFrom(
        backgroundColor: isChosen ? widget.color.withValues(alpha: 0.14) : null,
        foregroundColor: isChosen ? widget.color : null,
      ),
      onPressed: () => widget.onChosen(name),
      icon: Icon(folderIcon(name), size: 22),
    );
  }
}
