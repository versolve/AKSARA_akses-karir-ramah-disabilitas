import { Button } from '@/components/ui/button';
import { useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export function DeleteProfileCv({
    disabled = false,
    onProcessingChange,
}: {
    disabled?: boolean;
    onProcessingChange?: (processing: boolean) => void;
}) {
    const form = useForm({});

    const showError = () => {
        toast.error('CV gagal dihapus. Coba lagi.');
        return false;
    };

    const removeCv = () => {
        if (!window.confirm('Hapus CV dari profil Anda?')) return;

        form.delete('/app/profile/cv', {
            preserveScroll: true,
            onStart: () => onProcessingChange?.(true),
            onSuccess: () => { toast.success('CV berhasil dihapus.'); },
            onError: showError,
            onHttpException: showError,
            onNetworkError: showError,
            onFinish: () => onProcessingChange?.(false),
        });
    };

    return (
        <Button
            type="button"
            variant="outline"
            disabled={disabled || form.processing}
            onClick={removeCv}
            className="mt-2 min-h-10 w-full border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/50"
        >
            <Trash2 className="size-4" aria-hidden="true" />
            {form.processing ? 'Menghapus CV…' : 'Hapus CV'}
        </Button>
    );
}
