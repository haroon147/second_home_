import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Palette taken from the Second Home logo (same values as the website's index.css).
class C {
  static const cream = Color(0xFFFFF8EC);
  static const paper = Color(0xFFFFFDF8);
  static const ink = Color(0xFF1F2D5C);
  static const muted = Color(0xFF56607E);
  static const line = Color(0xFFE8DFD0);

  static const teal = Color(0xFF1597AB);
  static const tealDeep = Color(0xFF0E6F80);
  static const tealSoft = Color(0xFFD9F1F4);
  static const coral = Color(0xFFE3622C);
  static const coralDeep = Color(0xFFB04716);
  static const coralSoft = Color(0xFFFDE5D6);
  static const sun = Color(0xFFFFC93C);
  static const sunSoft = Color(0xFFFFF1C2);
  static const lavender = Color(0xFF8E4FBF);
  static const lavenderSoft = Color(0xFFEFE3F8);
  static const leaf = Color(0xFF8CC28A);
  static const leafDeep = Color(0xFF4D8C59);
  static const leafSoft = Color(0xFFE1F1DA);
  static const sky = Color(0xFF6DBBE2);
  static const skySoft = Color(0xFFE0F1FA);
  static const wa = Color(0xFF25D366);

  /// Named colours used in the content data ('teal', 'coral', ...): (strong, soft).
  static (Color, Color) named(String? name) => switch (name) {
        'coral' => (coralDeep, coralSoft),
        'lavender' => (lavender, lavenderSoft),
        'green' => (leafDeep, leafSoft),
        'yellow' => (const Color(0xFF9A6B00), sunSoft),
        'sky' => (const Color(0xFF2D7FA8), skySoft),
        _ => (tealDeep, tealSoft),
      };
}

ThemeData buildTheme(bool urdu) {
  final base = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: C.teal,
      primary: C.tealDeep,
      secondary: C.coral,
      surface: C.cream,
      onSurface: C.ink,
    ),
    scaffoldBackgroundColor: C.cream,
  );

  // Urdu uses Noto Nastaliq, which needs generous line height.
  final body = urdu ? GoogleFonts.notoNastaliqUrduTextTheme(base.textTheme) : GoogleFonts.nunitoTextTheme(base.textTheme);
  TextStyle? head(TextStyle? s) => urdu
      ? GoogleFonts.notoNastaliqUrdu(textStyle: s, fontWeight: FontWeight.w700, height: 1.9)
      : GoogleFonts.fredoka(textStyle: s, fontWeight: FontWeight.w600, height: 1.15);

  final text = body
      .copyWith(
        displaySmall: head(body.displaySmall),
        headlineMedium: head(body.headlineMedium),
        headlineSmall: head(body.headlineSmall),
        titleLarge: head(body.titleLarge),
        titleMedium: head(body.titleMedium),
        bodyLarge: body.bodyLarge?.copyWith(height: urdu ? 2.1 : 1.5, fontSize: urdu ? 15 : 16.5),
        bodyMedium: body.bodyMedium?.copyWith(height: urdu ? 2.0 : 1.45),
      )
      .apply(bodyColor: C.ink, displayColor: C.ink);

  final shape = RoundedRectangleBorder(borderRadius: BorderRadius.circular(999));
  const pad = EdgeInsets.symmetric(horizontal: 22, vertical: 14);

  return base.copyWith(
    textTheme: text,
    appBarTheme: AppBarTheme(
      backgroundColor: C.cream,
      foregroundColor: C.ink,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      centerTitle: false,
      titleTextStyle: text.titleLarge,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(backgroundColor: C.coral, foregroundColor: Colors.white, shape: shape, padding: pad, textStyle: text.labelLarge?.copyWith(fontWeight: FontWeight.w800, fontSize: 15.5)),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(foregroundColor: C.ink, side: const BorderSide(color: C.ink, width: 1.6), shape: shape, padding: pad, textStyle: text.labelLarge?.copyWith(fontWeight: FontWeight.w800, fontSize: 15.5)),
    ),
    cardTheme: CardThemeData(
      color: C.paper,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22), side: const BorderSide(color: C.line)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: C.paper,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: C.line, width: 1.5)),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: C.line, width: 1.5)),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: C.teal, width: 2)),
    ),
    chipTheme: base.chipTheme.copyWith(
      backgroundColor: C.paper,
      selectedColor: C.tealSoft,
      side: const BorderSide(color: C.line, width: 1.5),
      shape: shape,
      labelStyle: text.bodyMedium?.copyWith(fontWeight: FontWeight.w700),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: C.paper,
      indicatorColor: C.tealSoft,
      surfaceTintColor: Colors.transparent,
      labelTextStyle: WidgetStatePropertyAll(text.labelSmall?.copyWith(fontWeight: FontWeight.w700, height: urdu ? 1.6 : null)),
    ),
    dividerTheme: const DividerThemeData(color: C.line, space: 1),
  );
}
