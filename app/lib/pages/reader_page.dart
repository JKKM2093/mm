import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:syncfusion_flutter_pdfviewer/pdfviewer.dart';

import '../models/models.dart';
import '../services/translation_service.dart';

class ReaderPage extends StatefulWidget {
  const ReaderPage({super.key});

  @override
  State<ReaderPage> createState() => _ReaderPageState();
}

class _ReaderPageState extends State<ReaderPage> {
  File? _file;
  String? _extension;
  final PdfViewerController _pdfController = PdfViewerController();
  final GlobalKey<SfPdfViewerState> _pdfKey = GlobalKey();

  String _targetLang = 'pl';
  OverlayEntry? _overlay;

  Future<void> _pickFile() async {
    final res = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf', 'epub', 'txt', 'mobi'],
    );
    if (res != null && res.files.isNotEmpty) {
      final path = res.files.single.path;
      if (path != null) {
        setState(() {
          _file = File(path);
          _extension = path.split('.').last.toLowerCase();
        });
      }
    }
  }

  void _showTranslateButton(BuildContext context, Rect globalRect, String text,
      {required int page}) {
    _overlay?.remove();
    final overlay = OverlayEntry(builder: (ctx) {
      return Positioned(
        left: globalRect.right + 8,
        top: globalRect.top,
        child: Material(
          elevation: 2,
          borderRadius: BorderRadius.circular(8),
          child: InkWell(
            onTap: () async {
              _overlay?.remove();
              final svc = context.read<TranslationService>();
              final req = TranslateRequest(
                snippet: text,
                targetLang: _targetLang,
                position: Position(bookId: _file?.path ?? 'unknown', page: page),
              );
              try {
                final resp = await svc.translate(req);
                if (!mounted) return;
                _showInlineTranslation(resp.translation, globalRect);
              } catch (e) {
                if (!mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Translation failed: $e')),
                );
              }
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: const [
                  Icon(Icons.translate, size: 18),
                  SizedBox(width: 6),
                  Text('Przetłumacz'),
                ],
              ),
            ),
          ),
        ),
      );
    });
    Overlay.of(context, rootOverlay: true).insert(overlay);
    _overlay = overlay;
  }

  void _showInlineTranslation(String translation, Rect targetRect) {
    final overlay = OverlayEntry(builder: (ctx) {
      return Positioned(
        left: targetRect.left,
        top: targetRect.bottom + 8,
        child: Material(
          elevation: 3,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            constraints: const BoxConstraints(maxWidth: 400),
            padding: const EdgeInsets.all(12),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: Text(translation)),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => _overlay?.remove(),
                  tooltip: 'Zamknij',
                ),
              ],
            ),
          ),
        ),
      );
    });
    _overlay?.remove();
    Overlay.of(context, rootOverlay: true).insert(overlay);
    _overlay = overlay;
  }

  @override
  void dispose() {
    _overlay?.remove();
    _pdfController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final file = _file;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Czytnik + Tłumacz'),
        actions: [
          DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              value: _targetLang,
              onChanged: (v) => setState(() => _targetLang = v ?? 'pl'),
              items: const [
                DropdownMenuItem(value: 'pl', child: Text('Polski')),
                DropdownMenuItem(value: 'en', child: Text('English')),
                DropdownMenuItem(value: 'de', child: Text('Deutsch')),
                DropdownMenuItem(value: 'es', child: Text('Español')),
              ],
            ),
          ),
          const SizedBox(width: 8),
          IconButton(
            onPressed: _pickFile,
            icon: const Icon(Icons.folder_open),
            tooltip: 'Otwórz plik',
          ),
        ],
      ),
      body: file == null
          ? const Center(child: Text('Otwórz plik PDF/EPUB/TXT/MOBI'))
          : _extension == 'pdf'
              ? Stack(
                  children: [
                    SfPdfViewer.file(
                      file,
                      key: _pdfKey,
                      controller: _pdfController,
                      canShowScrollStatus: true,
                      onTextSelectionChanged: (details) {
                        if (details.selectedText == null ||
                            details.globalSelectedRegion == null) {
                          _overlay?.remove();
                          return;
                        }
                        final rect = details.globalSelectedRegion!;
                        final text = details.selectedText!;
                        final page = details.pageNumber ?? _pdfController.pageNumber;
                        _showTranslateButton(context, rect, text, page: page);
                      },
                    ),
                  ],
                )
              : const Center(
                  child: Text('Podgląd dla tego formatu będzie dodany wkrótce'),
                ),
    );
  }
}