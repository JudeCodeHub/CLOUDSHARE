import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';

// The orders the server offers; `query` is what it calls them
enum SortOrder {
  newest('date_desc', 'Newest first', 'Newest'),
  oldest('date_asc', 'Oldest first', 'Oldest'),
  nameAsc('name_asc', 'Name, A to Z', 'Name A-Z'),
  nameDesc('name_desc', 'Name, Z to A', 'Name Z-A'),
  largest('size_desc', 'Largest first', 'Largest'),
  smallest('size_asc', 'Smallest first', 'Smallest');

  const SortOrder(this.query, this.label, this.shortLabel);

  final String query;
  final String label;
  final String shortLabel;
}

class SortChoice extends Notifier<SortOrder> {
  SortChoice([this.store]);

  // Holds the chosen order; without one it stays in memory
  final File? store;

  @override
  SortOrder build() {
    final file = store;
    if (file == null || !file.existsSync()) return SortOrder.newest;
    final saved = file.readAsStringSync();
    return SortOrder.values.firstWhere(
      (order) => order.query == saved,
      orElse: () => SortOrder.newest,
    );
  }

  void choose(SortOrder order) {
    state = order;
    store?.writeAsStringSync(order.query);
  }
}

final sortChoiceProvider = NotifierProvider<SortChoice, SortOrder>(
  SortChoice.new,
);
