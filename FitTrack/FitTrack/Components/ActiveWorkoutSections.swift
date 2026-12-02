import SwiftUI

enum ActiveWorkoutField: Hashable {
    case weight(UUID)
    case reps(UUID)
}

struct WorkoutSessionHeader: View {
    let startedAt: Date
    let completedSets: Int
    let totalSets: Int
    let prBanner: PRAlert?
    @Bindable var restTimer: RestTimerManager
    let onCancelRest: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            if let prBanner {
                PRBannerView(alert: prBanner)
            }

            SessionTimerView(startedAt: startedAt)

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("\(completedSets) of \(totalSets) sets")
                        .font(.caption)
                        .foregroundStyle(AppTheme.textSecondary)
                    Spacer()
                    Text("\(progressPercent)%")
                        .font(.caption.monospacedDigit())
                        .foregroundStyle(AppTheme.primary)
                }
                PremiumProgressBar(value: progressValue, tint: AppTheme.primary)
                    .frame(height: 2)
            }

            if restTimer.isActive {
                RestTimerBar(restTimer: restTimer, onCancel: onCancelRest)
            }
        }
    }

    private var progressValue: Double {
        guard totalSets > 0 else { return 0 }
        return Double(completedSets) / Double(totalSets)
    }

    private var progressPercent: Int {
        Int(progressValue * 100)
    }
}

struct ActiveExerciseList: View {
    let exercises: [ActiveExercise]
    let lastSessionByExercise: [String: String]
    @Binding var expandedExerciseID: UUID?
    var focusedField: FocusState<ActiveWorkoutField?>.Binding
    var onSetToggle: (Int, Int, Bool) -> Void
    var onWeightChange: (Int, Int, Int) -> Void
    var onRepsChange: (Int, Int, Int) -> Void
    var onRIRChange: (Int, Int, Int?) -> Void
    var onSwapExercise: ((Int) -> Void)? = nil
    var onAddSet: ((Int) -> Void)? = nil

    var body: some View {
        ForEach(exercises.indices, id: \.self) { exerciseIndex in
            ActiveExerciseCard(
                exercise: exercises[exerciseIndex],
                exerciseIndex: exerciseIndex,
                lastSession: lastSessionByExercise[exercises[exerciseIndex].name],
                expandedExerciseID: $expandedExerciseID,
                focusedField: focusedField,
                onSetToggle: onSetToggle,
                onWeightChange: onWeightChange,
                onRepsChange: onRepsChange,
                onRIRChange: onRIRChange,
                onSwapExercise: onSwapExercise,
                onAddSet: onAddSet
            )
        }
    }
}

private struct ActiveExerciseCard: View {
    let exercise: ActiveExercise
    let exerciseIndex: Int
    let lastSession: String?
    @Binding var expandedExerciseID: UUID?
    var focusedField: FocusState<ActiveWorkoutField?>.Binding
    var onSetToggle: (Int, Int, Bool) -> Void
    var onWeightChange: (Int, Int, Int) -> Void
    var onRepsChange: (Int, Int, Int) -> Void
    var onRIRChange: (Int, Int, Int?) -> Void
    var onSwapExercise: ((Int) -> Void)?
    var onAddSet: ((Int) -> Void)?
    @State private var isFormCueExpanded = false

    private var isExpanded: Bool {
        expandedExerciseID == exercise.id
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 10) {
                Button {
                    expandedExerciseID = isExpanded ? nil : exercise.id
                } label: {
                    VStack(alignment: .leading, spacing: 9) {
                        Text(exercise.name)
                            .font(.system(size: 17, weight: .bold))
                            .foregroundStyle(AppTheme.textPrimary)
                            .multilineTextAlignment(.leading)
                        HStack(spacing: 7) {
                            Text(exercise.muscle)
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(AppTheme.textSecondary)
                                .padding(.horizontal, 9)
                                .padding(.vertical, 6)
                                .background(AppTheme.border)
                                .clipShape(Capsule())
                            if exercise.name.localizedCaseInsensitiveContains("/ arm") {
                                Text("/ arm")
                                    .font(.system(size: 11, weight: .bold))
                                    .foregroundStyle(AppTheme.primary)
                                    .padding(.horizontal, 9)
                                    .padding(.vertical, 6)
                                    .background(AppTheme.primaryMuted)
                                    .clipShape(Capsule())
                            }
                            Text("\(exercise.sets.filter(\.isCompleted).count)/\(exercise.sets.count)")
                                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                                .foregroundStyle(AppTheme.textSecondary)
                                .monospacedDigit()
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)

                Menu {
                    if let onSwapExercise {
                        Button {
                            onSwapExercise(exerciseIndex)
                        } label: {
                            Label("Swap exercise", systemImage: "arrow.triangle.2.circlepath")
                        }
                    }
                    if let videoURL = URL(string: exercise.videoURL), !exercise.videoURL.isEmpty {
                        Link(destination: videoURL) {
                            Label("Watch demo", systemImage: "play.rectangle")
                        }
                    }
                    if let onAddSet {
                        Button {
                            onAddSet(exerciseIndex)
                        } label: {
                            Label("Add set", systemImage: "plus")
                        }
                    }
                } label: {
                    Image(systemName: "ellipsis")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 38, height: 38)
                        .background(AppTheme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                        .overlay(
                            RoundedRectangle(cornerRadius: 11, style: .continuous)
                                .stroke(AppTheme.border, lineWidth: 1)
                        )
                }
                .accessibilityLabel("Exercise options")
            }

            VStack(alignment: .leading, spacing: 8) {
                Button {
                    withAnimation(.easeInOut(duration: 0.18)) {
                        isFormCueExpanded.toggle()
                    }
                } label: {
                    HStack(spacing: 7) {
                        Image(systemName: "info.circle")
                            .font(.system(size: 12, weight: .semibold))
                        Text("Form Cue")
                            .font(.system(size: 12, weight: .semibold))
                        Spacer()
                        Image(systemName: isFormCueExpanded ? "chevron.up" : "chevron.down")
                            .font(.system(size: 10, weight: .bold))
                    }
                    .foregroundStyle(AppTheme.textSecondary)
                    .padding(.horizontal, 11)
                    .padding(.vertical, 9)
                    .background(AppTheme.border)
                    .clipShape(Capsule())
                }
                .buttonStyle(.plain)

                if isFormCueExpanded {
                    Text(exercise.instructions.isEmpty ? "No form cue available." : exercise.instructions)
                        .font(.system(size: 13))
                        .foregroundStyle(AppTheme.textSecondary)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(AppTheme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                }
            }

            if isExpanded {
                HStack(spacing: 6) {
                    Text("SET")
                        .frame(width: 42, alignment: .leading)
                    Text("PREVIOUS")
                        .frame(width: 72, alignment: .leading)
                    Text("LBS")
                        .frame(maxWidth: .infinity)
                    Text("REPS")
                        .frame(maxWidth: .infinity)
                    Spacer().frame(width: 40)
                }
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(AppTheme.textSecondary)
                .padding(.horizontal, 8)

                VStack(spacing: 6) {
                    ForEach(exercise.sets.indices, id: \.self) { setIndex in
                        ActiveSetRow(
                            set: exercise.sets[setIndex],
                            hasCrownSet: exercise.hasCrownSet,
                            previousLabel: exercise.sets[setIndex].previousLabel
                                ?? (setIndex == 0 ? lastSession : nil),
                            exerciseIndex: exerciseIndex,
                            setIndex: setIndex,
                            focusedField: focusedField,
                            onSetToggle: onSetToggle,
                            onWeightChange: onWeightChange,
                            onRepsChange: onRepsChange,
                            onRIRChange: onRIRChange
                        )
                    }
                }
            }
        }
        .padding(14)
        .background(AppTheme.card)
        .clipShape(RoundedRectangle(cornerRadius: AppTheme.cardRadius, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: AppTheme.cardRadius, style: .continuous)
                .stroke(AppTheme.border, lineWidth: 1)
        )
        .animation(.easeInOut(duration: 0.18), value: isFormCueExpanded)
        .animation(.easeInOut(duration: 0.18), value: isExpanded)
    }
}

private struct ActiveSetRow: View {
    let set: ActiveSet
    let hasCrownSet: Bool
    let previousLabel: String?
    let exerciseIndex: Int
    let setIndex: Int
    var focusedField: FocusState<ActiveWorkoutField?>.Binding
    var onSetToggle: (Int, Int, Bool) -> Void
    var onWeightChange: (Int, Int, Int) -> Void
    var onRepsChange: (Int, Int, Int) -> Void
    var onRIRChange: (Int, Int, Int?) -> Void

    private var setLabel: String {
        guard !set.isCrown else { return "F1" }
        return "W\(max(1, set.setNumber - (hasCrownSet ? 1 : 0)))"
    }

    var body: some View {
        HStack(spacing: 6) {
            Menu {
                Section("Reps in reserve") {
                    Button("3 RIR") { onRIRChange(exerciseIndex, setIndex, 3) }
                    Button("2 RIR") { onRIRChange(exerciseIndex, setIndex, 2) }
                    Button("1 RIR") { onRIRChange(exerciseIndex, setIndex, 1) }
                    Button("0 RIR") { onRIRChange(exerciseIndex, setIndex, 0) }
                    Button("Clear RIR") { onRIRChange(exerciseIndex, setIndex, nil) }
                }
            } label: {
                VStack(spacing: 1) {
                    Text(setLabel)
                        .font(.system(size: 11, weight: .bold, design: .monospaced))
                    if let rir = set.rir {
                        Text("RIR \(rir)")
                            .font(.system(size: 8, weight: .semibold))
                    }
                }
                .foregroundStyle(set.isCrown ? AppTheme.primary : AppTheme.textSecondary)
                .frame(width: 42, height: 40)
                .background(set.isCrown ? AppTheme.primary.opacity(0.15) : AppTheme.surface)
                .clipShape(Capsule())
            }
            .buttonStyle(.plain)
            .accessibilityHint("Tap to set reps in reserve")

            Text(previousLabel ?? "—")
                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                .foregroundStyle(AppTheme.textSecondary)
                .monospacedDigit()
                .lineLimit(1)
                .frame(width: 72, alignment: .leading)

            SetValueField(
                value: Binding(
                    get: { set.weight },
                    set: { onWeightChange(exerciseIndex, setIndex, $0) }
                ),
                minimum: 0,
                focused: focusedField,
                equals: .weight(set.id)
            )
            .frame(maxWidth: .infinity)

            SetValueField(
                value: Binding(
                    get: { set.reps },
                    set: { onRepsChange(exerciseIndex, setIndex, $0) }
                ),
                minimum: 1,
                focused: focusedField,
                equals: .reps(set.id)
            )
            .frame(maxWidth: .infinity)

            Button {
                onSetToggle(exerciseIndex, setIndex, !set.isCompleted)
            } label: {
                Image(systemName: set.isCompleted ? "checkmark" : "circle")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(set.isCompleted ? AppTheme.onPrimary : AppTheme.textSecondary)
                    .frame(width: 40, height: 44)
                    .background(set.isCompleted ? AppTheme.success : AppTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .stroke(set.isCompleted ? AppTheme.success : AppTheme.border, lineWidth: 1)
                    )
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 4)
        .background(
            set.isCompleted
                ? AppTheme.success.opacity(0.08)
                : Color.clear
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}
