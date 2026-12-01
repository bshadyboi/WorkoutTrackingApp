import SwiftUI

struct SetValueField<FocusValue: Hashable>: View {
    @Binding var value: Int
    var minimum: Int = 0
    var focused: FocusState<FocusValue?>.Binding
    var equals: FocusValue

    @State private var text = ""

    private var isFocused: Bool {
        focused.wrappedValue == equals
    }

    var body: some View {
        TextField("0", text: $text)
            .keyboardType(.numberPad)
            .multilineTextAlignment(.center)
            .font(.system(size: 20, weight: .semibold, design: .monospaced))
            .foregroundStyle(AppTheme.textPrimary)
            .monospacedDigit()
            .padding(.horizontal, 6)
            .frame(height: 44)
            .background(AppTheme.background)
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .stroke(isFocused ? AppTheme.border : Color.clear, lineWidth: 1)
            )
            .focused(focused, equals: equals)
            .onAppear { syncTextFromValue() }
            .onChange(of: value) { _, _ in
                if !isFocused { syncTextFromValue() }
            }
            .onChange(of: focused.wrappedValue) { old, new in
                let wasFocused = old == equals
                let nowFocused = new == equals
                if nowFocused && !wasFocused {
                    text = "\(value)"
                } else if wasFocused && !nowFocused {
                    commitText()
                }
            }
            .onChange(of: text) { _, newValue in
                guard isFocused else { return }
                let digits = newValue.filter(\.isNumber)
                if digits != newValue {
                    text = digits
                    return
                }
                guard !digits.isEmpty else { return }
                if let parsed = Int(digits) {
                    value = max(parsed, minimum)
                }
            }
    }

    private func syncTextFromValue() {
        text = value == 0 && minimum == 0 ? "" : "\(value)"
    }

    private func commitText() {
        let digits = text.filter(\.isNumber)
        if let parsed = Int(digits), !digits.isEmpty {
            value = max(parsed, minimum)
        } else {
            value = minimum
        }
        syncTextFromValue()
    }
}
