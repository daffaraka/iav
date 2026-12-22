import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';

export function useOperasionalState({ queryParams, activeTable }) {
    const [searchInput, setSearchInput] = useState(queryParams.search || '');
    const [viewMode, setViewMode] = useState('table');
    const [autoMonitor, setAutoMonitor] = useState(false);
    const [isLoadingTable, setIsLoadingTable] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectedRowUids, setSelectedRowUids] = useState([]);
    const [inspectRow, setInspectRow] = useState(null);
    const [deleteModal, setDeleteModal] = useState(null);

    const searchTimerRef = useRef(null);
    const activeTableName = activeTable?.meta?.name || queryParams.table || '';

    useEffect(() => {
        setSearchInput(queryParams.search || '');
        setSelectedRowUids([]);
    }, [activeTableName]);

    useEffect(() => {
        if (!autoMonitor) return undefined;
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['activeTable', 'tablesCatalog', 'monitoringSummary'],
                    preserveState: true,
                    preserveScroll: true,
                });
            }
        }, 10000);
        return () => clearInterval(intervalId);
    }, [autoMonitor]);

    const loadQuery = (overrides = {}, onlyProps = ['activeTable', 'queryParams']) => {
        setIsLoadingTable(true);
        router.get(
            '/operasional',
            {
                table: activeTableName,
                category: queryParams.category || 'all',
                search: searchInput,
                sort_by: queryParams.sort_by || '',
                sort_dir: queryParams.sort_dir || 'desc',
                per_page: queryParams.per_page || 15,
                page: queryParams.page || 1,
                ...overrides,
            },
            {
                only: onlyProps,
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onFinish: () => setIsLoadingTable(false),
            }
        );
    };

    const handleSelectTable = (tableName) => {
        if (tableName === activeTableName) return;
        setSearchInput('');
        setSelectedRowUids([]);
        loadQuery(
            { table: tableName, search: '', sort_by: '', sort_dir: 'desc', page: 1 },
            ['activeTable', 'queryParams', 'tablesCatalog', 'monitoringSummary']
        );
    };

    const handleSelectCategory = (categoryKey) => {
        loadQuery({ category: categoryKey, table: '', search: '', sort_by: '', page: 1 }, ['activeTable', 'queryParams']);
    };

    const handleSearchChange = (value) => {
        setSearchInput(value);
        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        searchTimerRef.current = setTimeout(() => {
            loadQuery({ search: value, page: 1 });
        }, 350);
    };

    const handleSortChange = (columnName) => {
        const nextDir = queryParams.sort_by === columnName && queryParams.sort_dir === 'asc' ? 'desc' : 'asc';
        loadQuery({ sort_by: columnName, sort_dir: nextDir, page: 1 });
    };

    const handleToggleRowSelection = (uid) => {
        setSelectedRowUids((prev) => (prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]));
    };

    const handleToggleSelectAllPage = (checked) => {
        const pageUids = (activeTable?.rows || []).map((r) => r.row_uid);
        setSelectedRowUids(checked ? pageUids : []);
    };

    const handleConfirmDelete = ({ type, rowKey, rowKeys, forceFkBypass, confirmed }) => {
        setIsDeleting(true);
        const onFinish = () => {
            setIsDeleting(false);
            setDeleteModal(null);
            setSelectedRowUids([]);
        };

        const category = queryParams.category || 'all';
        if (type === 'truncate') {
            router.delete('/operasional/truncate', {
                data: { table: activeTableName, confirmed, disable_fk_checks: forceFkBypass, category },
                preserveScroll: true,
                onFinish,
            });
            return;
        }

        if (type === 'bulk') {
            router.delete('/operasional/bulk', {
                data: { table: activeTableName, row_keys: rowKeys, force: forceFkBypass, category },
                preserveScroll: true,
                onFinish,
            });
            return;
        }

        router.delete('/operasional/row', {
            data: { table: activeTableName, row_key: rowKey, force: forceFkBypass, category },
            preserveScroll: true,
            onFinish,
        });
    };

    const selectedRowKeys = (activeTable?.rows || [])
        .filter((r) => selectedRowUids.includes(r.row_uid))
        .map((r) => r.row_key);

    return {
        activeTableName,
        searchInput,
        viewMode,
        setViewMode,
        autoMonitor,
        setAutoMonitor,
        isLoadingTable,
        isDeleting,
        selectedRowUids,
        selectedRowKeys,
        inspectRow,
        setInspectRow,
        deleteModal,
        setDeleteModal,
        loadQuery,
        handleSelectTable,
        handleSelectCategory,
        handleSearchChange,
        handleSortChange,
        handleToggleRowSelection,
        handleToggleSelectAllPage,
        handleConfirmDelete,
    };
}
