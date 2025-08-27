import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'pages/reader_page.dart';
import 'services/translation_service.dart';

void main() {
  runApp(const EReaderTranslatorApp());
}

class EReaderTranslatorApp extends StatelessWidget {
  const EReaderTranslatorApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<TranslationService>(create: (_) => TranslationService()),
      ],
      child: MaterialApp(
        title: 'Reader + Translator',
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
          useMaterial3: true,
        ),
        home: const ReaderPage(),
      ),
    );
  }
}