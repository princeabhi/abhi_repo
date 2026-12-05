import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/design/components/Avatar';
import { Button, IconButton } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { Chip } from '@/design/components/Chip';
import { CurrencyField } from '@/design/components/CurrencyPicker';
import { DateField } from '@/design/components/DateField';
import { Icon } from '@/design/components/Icon';
import { Input } from '@/design/components/Input';
import { SegmentedControl } from '@/design/components/SegmentedControl';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { BILLING_CYCLES } from '@/domain/cycles';
import { CATEGORIES, STATUSES } from '@/domain/schemas';
import { colorForName, MONOGRAM_PALETTE } from '@/domain/templates';
import { amountDigits, initialValues, validate, type FormErrors, type FormValues } from '@/features/subscriptions/formState';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/stores/useAppStore';

export default function EditSubscriptionScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const params = useLocalSearchParams<{ id?: string; template?: string; name?: string }>();
  const subscriptions = useAppStore((s) => s.subscriptions);
  const baseCurrency = useAppStore((s) => s.settings.baseCurrency);
  const today = useAppStore((s) => s.today);
  const saveSubscription = useAppStore((s) => s.saveSubscription);
  const deleteSubscription = useAppStore((s) => s.deleteSubscription);
  const existing = params.id ? subscriptions.find((s) => s.id === params.id) : undefined;

  const [values, setValues] = useState<FormValues>(() =>
    initialValues({ existing, templateKey: params.template, name: params.name, baseCurrency, today }),
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((v) => {
      const next = { ...v, [key]: value };
      // Keep the monogram colour in sync with the name until the user picks one.
      if (key === 'name' && !v.colorTouched) next.color = colorForName(String(value) || 'Renewly');
      if (key === 'name' && !existing) next.merchantKey = null;
      return next;
    });
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const errorText = (key: keyof FormValues) => {
    const code = errors[key];
    if (!code) return null;
    return t(`form.errors.${code}`, { digits: amountDigits(values.currency) });
  };

  const swatches = useMemo(() => {
    const list: string[] = [...MONOGRAM_PALETTE];
    if (!list.includes(values.color)) list.unshift(values.color);
    return list;
  }, [values.color]);

  const onSave = async () => {
    const result = validate(values);
    if (!result.ok) {
      haptics.error();
      setErrors(result.errors);
      return;
    }
    setSaving(true);
    try {
      const saved = await saveSubscription(result.input, existing?.id);
      haptics.success();
      if (existing) router.back();
      else router.replace(`/subscription/${saved.id}`);
    } catch (e) {
      haptics.error();
      Alert.alert(t('common.error'), String(e));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!existing) return;
    haptics.warning();
    Alert.alert(t('form.deleteTitle', { name: existing.name }), t('form.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteSubscription(existing.id);
          haptics.success();
          router.dismissTo('/subscriptions');
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12 }}>
        <IconButton icon="close" label={t('common.close')} onPress={() => router.back()} />
        <Text variant="heading" accessibilityRole="header">
          {existing ? t('form.titleEdit') : t('form.titleNew')}
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 120, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Avatar name={values.name || '?'} color={values.color} size={64} />
        </View>

        <Input label={t('form.name')} value={values.name} onChangeText={(v) => set('name', v)} placeholder={t('form.namePlaceholder')} error={errorText('name')} maxLength={80} autoCapitalize="words" returnKeyType="next" />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 3 }}>
            <Input
              label={t('form.amount')}
              value={values.amount}
              onChangeText={(v) => set('amount', v)}
              keyboardType="decimal-pad"
              placeholder={amountDigits(values.currency) ? `0.${'0'.repeat(amountDigits(values.currency))}` : '0'}
              error={errorText('amount')}
              style={{ fontSize: 20 }}
            />
          </View>
          <View style={{ flex: 2 }}>
            <CurrencyField label={t('form.currency')} value={values.currency} onChange={(c) => set('currency', c)} />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="label" tone="muted">
            {t('form.cycle')}
          </Text>
          <SegmentedControl
            accessibilityLabel={t('form.cycle')}
            segments={BILLING_CYCLES.map((c) => ({ value: c, label: t(`cycle.${c}`) }))}
            value={values.billingCycle}
            onChange={(c) => set('billingCycle', c)}
          />
        </View>
        {values.billingCycle === 'custom' ? (
          <Input label={t('form.intervalDays')} value={values.customDays} onChangeText={(v) => set('customDays', v.replace(/[^0-9٠-٩]/g, ''))} keyboardType="number-pad" error={errorText('customDays')} maxLength={4} />
        ) : null}

        <DateField label={t('form.startDate')} value={values.startDate} onChange={(d) => set('startDate', d)} hint={t('form.startDateHint')} error={errorText('startDate')} />

        <View style={{ gap: 8 }}>
          <Text variant="label" tone="muted">
            {t('form.status')}
          </Text>
          <SegmentedControl accessibilityLabel={t('form.status')} segments={STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))} value={values.status} onChange={(s) => set('status', s)} />
        </View>
        {values.status === 'trial' ? (
          <DateField label={t('form.trialEnd')} value={values.trialEndDate} onChange={(d) => set('trialEndDate', d)} error={errorText('trialEndDate')} />
        ) : null}

        <View style={{ gap: 8 }}>
          <Text variant="label" tone="muted">
            {t('form.category')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={t(`category.${c}`)} selected={values.category === c} onPress={() => set('category', c)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="label" tone="muted">
            {t('form.color')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {swatches.map((c) => {
              const selected = c === values.color;
              return (
                <Pressable
                  key={c}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${t('form.color')} ${c}`}
                  onPress={() => {
                    haptics.tap();
                    setValues((v) => ({ ...v, color: c, colorTouched: true }));
                  }}
                  style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: selected ? palette.text : 'transparent' }}
                >
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c }} />
                </Pressable>
              );
            })}
          </View>
        </View>

        <Input label={`${t('form.paymentMethod')} · ${t('common.optional')}`} value={values.paymentMethodLabel} onChangeText={(v) => set('paymentMethodLabel', v)} placeholder={t('form.paymentMethodPlaceholder')} maxLength={60} />
        <Input label={`${t('form.planLabel')} · ${t('common.optional')}`} value={values.planLabel} onChangeText={(v) => set('planLabel', v)} placeholder={t('form.planLabelPlaceholder')} maxLength={40} />
        <Input label={`${t('form.notes')} · ${t('common.optional')}`} value={values.notes} onChangeText={(v) => set('notes', v)} multiline maxLength={1000} style={{ minHeight: 80, textAlignVertical: 'top' }} />

        <Card elevated={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="moon-outline" size={20} tone="textMuted" />
          <View style={{ flex: 1 }}>
            <Text weight="semibold">{t('form.unused')}</Text>
            <Text variant="caption" tone="muted">
              {t('form.unusedHint')}
            </Text>
          </View>
          <Switch
            accessibilityLabel={t('form.unused')}
            value={values.isUnused}
            onValueChange={(v) => {
              haptics.tap();
              set('isUnused', v);
            }}
            trackColor={{ true: palette.primary, false: palette.surface2 }}
          />
        </Card>

        {existing ? <Button label={t('common.delete')} variant="destructive" icon="trash-outline" onPress={onDelete} fullWidth /> : null}
      </ScrollView>

      <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, padding: 20, paddingBottom: insets.bottom + 12, backgroundColor: palette.bg, borderTopWidth: 1, borderTopColor: palette.border }}>
        <Button label={t('common.save')} size="lg" fullWidth loading={saving} onPress={onSave} hapticStyle="none" />
      </View>
    </KeyboardAvoidingView>
  );
}
