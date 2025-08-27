class Position {
  Position({
    required this.bookId,
    this.page,
    this.offsetStart,
    this.offsetEnd,
  });

  final String bookId;
  final int? page;
  final int? offsetStart;
  final int? offsetEnd;

  Map<String, Object?> toJson() => {
        'book_id': bookId,
        'page': page,
        'offset_start': offsetStart,
        'offset_end': offsetEnd,
      };
}

class TranslateRequest {
  TranslateRequest({
    required this.snippet,
    required this.targetLang,
    required this.position,
    this.contextBefore = '',
    this.contextAfter = '',
  });

  final String snippet;
  final String targetLang;
  final Position position;
  final String contextBefore;
  final String contextAfter;

  Map<String, Object?> toJson() => {
        'snippet': snippet,
        'context_before': contextBefore,
        'context_after': contextAfter,
        'target_lang': targetLang,
        'position': position.toJson(),
      };
}

class TranslateResponse {
  TranslateResponse({
    required this.translation,
    required this.sourceLang,
    required this.targetLang,
    required this.position,
    this.confidence,
    this.cacheHit = false,
  });

  final String translation;
  final String sourceLang;
  final String targetLang;
  final Position position;
  final double? confidence;
  final bool cacheHit;

  factory TranslateResponse.fromJson(Map<String, Object?> json) =>
      TranslateResponse(
        translation: json['translation'] as String? ?? '',
        sourceLang: json['source_lang'] as String? ?? 'unknown',
        targetLang: json['target_lang'] as String? ?? '',
        position: Position(
          bookId: (json['position'] as Map)['book_id'] as String,
          page: (json['position'] as Map)['page'] as int?,
          offsetStart: (json['position'] as Map)['offset_start'] as int?,
          offsetEnd: (json['position'] as Map)['offset_end'] as int?,
        ),
        confidence: (json['confidence'] is num)
            ? (json['confidence'] as num).toDouble()
            : null,
        cacheHit: json['cache_hit'] == true,
      );
}